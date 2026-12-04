"""Import one filled 帖子上传许可.pages (or its Word export) into this site."""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
from datetime import date
from pathlib import Path, PurePosixPath
from zipfile import BadZipFile, ZipFile

ROOT = Path(__file__).resolve().parents[1]
NS = {
    "w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "wp": "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
}
FIELDS = ("图片", "标题", "简介", "时间线", "tag", "年份", "始作俑者")
CATEGORIES = {"小Linux", "Live2D", "网站/前端", "硬件拆解", "其他"}
IMAGE_HINT = re.compile(r"[（(]?图片\s*[:：]?\s*[（(]?记得点嵌入[!！]*[)）]*\s*$")
EXPORT = '''
on run argv
    set src to POSIX file (item 1 of argv)
    set dest to POSIX file (item 2 of argv)
    tell application id "com.apple.Pages"
        set permit to open src
        try
            export permit to dest as Microsoft Word
        on error msg number n
            close permit saving no
            error msg number n
        end try
        close permit saving no
    end tell
end run'''


def document(source, work):
    if source.suffix.lower() == ".docx":
        return source
    if source.suffix.lower() != ".pages":
        raise ValueError("请选择填好的 Pages 许可或它的 Word 导出文件")
    copy = work / "permit.pages"
    (shutil.copytree if source.is_dir() else shutil.copy2)(source, copy)
    out = work / "permit.docx"
    subprocess.run(["open", "-gj", "-b", "com.apple.Pages"], check=True)
    run = subprocess.run(["osascript", "-e", EXPORT, str(copy), str(out)], capture_output=True, text=True)
    if run.returncode:
        raise ValueError("Pages 导出失败：" + run.stderr.strip())
    return out


def sections(archive):
    xml = ET.fromstring(archive.read("word/document.xml"))
    rels = ET.fromstring(archive.read("word/_rels/document.xml.rels"))
    images = {r.get("Id"): r.get("Target") for r in rels
              if r.get("Type", "").endswith("/image") and r.get("TargetMode") != "External"}
    fields = {"图片": []}
    field = "图片"
    paragraphs = xml.findall(".//w:body/w:p", NS)
    if len(paragraphs) != len(xml.findall(".//w:p", NS)):
        raise ValueError("请在许可正文中填写字段、嵌入图片，表格或文本框内的段落无法归属")
    chars = {"{%s}t" % NS["w"]: None, "{%s}br" % NS["w"]: "\n", "{%s}tab" % NS["w"]: " "}
    for p in paragraphs:
        text = "".join(chars[n.tag] or n.text or "" for n in p.iter() if n.tag in chars).strip()
        name = text.rstrip(":：").strip()
        if name in FIELDS[1:]:
            field = name
            if field in fields:
                raise ValueError(f"重复字段：{field}")
            fields[field] = []
            text = ""
        if p.find(".//wp:anchor", NS) is not None:
            raise ValueError("图片必须以内联方式嵌入对应字段或时间线节点")
        pictures = []
        for blip in p.findall(".//a:blip", NS):
            rid = blip.get("{%s}embed" % NS["r"])
            target = PurePosixPath(images.get(rid, ""))
            if len(target.parts) != 2 or target.parts[0] != "media" or target.name == "..":
                raise ValueError("图片缺少文档内的嵌入关系，请重新嵌入原图")
            pictures.append(f"word/{target}")
        if pictures and field not in ("图片", "时间线"):
            raise ValueError(f"无法确定图片归属：{field or '文档开头'}")
        if field and (text or pictures):
            fields[field].append((text, pictures))
    fields.setdefault("时间线", [])
    if set(fields) != set(FIELDS):
        raise ValueError("许可缺少字段：" + "、".join(k for k in FIELDS if k not in fields))
    return fields


def value(fields, key):
    lines = [text for text, _ in fields[key]
             if text and not (key in ("tag", "始作俑者") and text.startswith("//"))]
    if not lines or any("替换该文字" in s or "从下方挑选" in s for s in lines):
        raise ValueError(f"{key}未填写")
    return "\n".join(lines)


def iso_date(s, field):
    if re.fullmatch(r"[0-9]{4}([.-])[0-9]{2}\1[0-9]{2}", s):
        try:
            return date.fromisoformat(s.replace(".", "-")).isoformat()
        except ValueError:
            pass
    raise ValueError(f"{field}需要有效的 YYYY.MM.DD 日期：{s}")


def events(rows):
    result = []
    current = None
    for text, pictures in rows:
        text = IMAGE_HINT.sub("", text).strip().rstrip("/／").strip()
        if re.fullmatch(r"日期\s*[/／]\s*点击输入文本", text) and not pictures:
            current = None
            continue
        if text:
            parts = re.split(r"\s*[/／]\s*", text, maxsplit=1)
            if len(parts) != 2 or not all(parts) or parts[0] == "日期" or "点击输入文本" in text:
                raise ValueError(f"时间线节点需填写日期和文字：{text}")
            current = {"label": iso_date(parts[0], "时间线节点"), "text": parts[1]}
            result.append(current)
        if pictures:
            if len(pictures) != 1 or current is None or "image" in current:
                raise ValueError("每个时间线节点只嵌入一张图，请放在该节点行内或紧接的空行")
            current["image"] = pictures[0]
    for event in result:
        if "image" not in event:
            raise ValueError(f"时间线节点缺少嵌入图：{event['label']}")
    return result


def media(archive, member, stem, work):
    temp = work / "embedded"
    temp.write_bytes(archive.read(member))
    output = subprocess.check_output(
        ["sips", "-g", "format", "-g", "pixelWidth", "-g", "pixelHeight", str(temp)], text=True)
    info = dict(re.findall(r"^\s*(format|pixelWidth|pixelHeight): (\w+)\s*$", output, re.M))
    fmt = info.get("format")
    if fmt not in ("jpeg", "png", "webp", "gif", "avif") or not all(
            info.get(k, "").isdigit() and int(info[k]) > 0 for k in ("pixelWidth", "pixelHeight")):
        raise ValueError(f"嵌入图格式或尺寸无法识别：{member}")
    name = f"{stem}.{'jpg' if fmt == 'jpeg' else fmt}"
    temp.rename(work / name)
    return {"file": name, "width": int(info["pixelWidth"]), "height": int(info["pixelHeight"])}


def import_post(source, slug, root=ROOT):
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug):
        raise ValueError("帖子 ID 仅允许小写英文、数字和分词连字符")
    records = root / "Material/incidents"
    target = records / f"{slug}.json"
    if os.path.lexists(target):
        raise FileExistsError(f"帖子 ID 已存在：{slug}")
    with tempfile.TemporaryDirectory(dir=root) as tmp:
        work = Path(tmp)
        with ZipFile(document(Path(source), work)) as archive:
            fields = sections(archive)
            title = value(fields, "标题")
            summary = value(fields, "简介")
            tag = value(fields, "tag")
            tag = "其他" if tag == "其它" else ("小Linux" if re.fullmatch(r"小\s+Linux", tag) else tag)
            author = value(fields, "始作俑者")
            if tag not in CATEGORIES or author not in ("小肥龙", "shalr", "小t"):
                raise ValueError("tag 或始作俑者须从许可中的选项选择一个")
            published = iso_date(value(fields, "年份"), "年份")
            covers = [img for _, pics in fields["图片"] for img in pics]
            if len(covers) != 1:
                raise ValueError("图片字段需要一张嵌入主图")
            timeline = events(fields["时间线"])
            cover = media(archive, covers[0], f"{slug}-cover", work)
            cover["alt"] = title
            record = dict(title=title, author=author, tag=tag, date=published, summary=summary, image=cover)
            names = [cover["file"]]
            for i, ev in enumerate(timeline, 1):
                ev["image"] = media(archive, ev["image"], f"{slug}-timeline-{i}", work)["file"]
                names.append(ev["image"])
            if timeline:
                record["timeline"] = timeline
        local_json = work / "record.json"
        local_json.write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        outputs = [(work / name, root / "assets/images" / name) for name in names]
        outputs.append((local_json, target))
        created = []
        try:
            for temp, dest in outputs:
                os.link(temp, dest)
                created.append(dest)
        except OSError:
            for dest in reversed(created):
                dest.unlink()
            raise
    return target


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("permit", type=Path)
    parser.add_argument("slug")
    args = parser.parse_args()
    try:
        print(import_post(args.permit, args.slug))
    except (ValueError, KeyError, BadZipFile, ET.ParseError, OSError, subprocess.SubprocessError) as err:
        sys.exit(f"导入失败：{err}")
