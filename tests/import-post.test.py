import json
import runpy
import struct
import tempfile
import unittest
import zlib
from pathlib import Path
from xml.etree.ElementTree import Element, SubElement, tostring
from zipfile import ZipFile

module = runpy.run_path(str(Path(__file__).resolve().parents[1] / "scripts/import-post.py"))
import_post = module["import_post"]
NS = module["NS"]


def png(red):
    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", 1, 1, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(bytes([0, red, 0, 0]))) + chunk(b"IEND", b""))


def fixture(path, rows):
    def tag(ns, name):
        return "{%s}%s" % (NS[ns], name)
    doc = Element(tag("w", "document"))
    body = SubElement(doc, tag("w", "body"))
    for text, image in rows:
        p = SubElement(body, tag("w", "p"))
        r = SubElement(p, tag("w", "r"))
        SubElement(r, tag("w", "t")).text = text
        if image:
            inline = SubElement(SubElement(r, tag("w", "drawing")), tag("wp", "inline"))
            SubElement(inline, tag("a", "blip"), {tag("r", "embed"): image})
    rels = Element("Relationships")
    with ZipFile(path, "w") as archive:
        for n in (3, 1, 2):
            name = f"media/embedded-{n}.png"
            SubElement(rels, "Relationship", Id=f"pic{n}", Target=name, Type=NS["r"] + "/image")
            archive.writestr(f"word/{name}", png(n))
        archive.writestr("word/document.xml", tostring(doc))
        archive.writestr("word/_rels/document.xml.rels", tostring(rels))


class PermitImport(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.records = self.root / "Material/incidents"
        self.images = self.root / "assets/images"
        self.records.mkdir(parents=True)
        self.images.mkdir(parents=True)
        self.doc = self.root / "permit.docx"
        self.lead = [("需要上传帖子?", None), ("图片:(记得点嵌入!!!!!)", "pic2"),
                     ("标题:", None), ("测试", None), ("简介", None), ("预览", None), ("时间线", None)]
        self.tail = [(line, None) for line in ("tag", "其它", "// 范围", "年份", "2026.11.19", "始作俑者", "小t")]
        self.rows = [("2026.11.01 / 第一条", "pic3"), ("2026.11.02 / 第二条", None), ("", "pic1")]

    def read(self, rows):
        fixture(self.doc, self.lead + rows + self.tail)
        return json.loads(import_post(self.doc, "example", self.root).read_text())

    def test_media_follows_inline_reference(self):
        record = self.read(self.rows)
        self.assertEqual((record["author"], record["tag"], record["date"]), ("小t", "其他", "2026-11-19"))
        self.assertEqual([n["label"] for n in record["timeline"]], ["2026-11-01", "2026-11-02"])
        names = [record["image"]["file"]] + [n["image"] for n in record["timeline"]]
        self.assertEqual([(self.images / name).read_bytes() for name in names], [png(n) for n in (2, 3, 1)])
        with self.assertRaises(FileExistsError):
            self.read([])
        self.assertEqual(len(list(self.images.iterdir())), 3)

    def test_untouched_optional_timeline(self):
        self.tail[1] = ("小 Linux", None)
        record = self.read([("日期 / 点击输入文本 / (图片:(记得点嵌入!!!!!)", None)])
        self.assertEqual(record["tag"], "小Linux")
        self.assertNotIn("timeline", record)
        self.assertEqual(len(list(self.images.iterdir())), 1)

    def test_invalid_inputs_leave_no_record_or_media(self):
        for rows in ([("2026.02.30 / 日期越界", "pic1")], [("2026.11.01 / 漏图", None)], [("", "pic1")]):
            with self.subTest(rows=rows), self.assertRaises(ValueError):
                self.read(rows)
            self.assertFalse(list(self.images.iterdir()) or list(self.records.iterdir()))
        self.lead[3] = ("使用标题替换该文字", None)
        with self.assertRaisesRegex(ValueError, "标题未填写"):
            self.read([])
        self.assertFalse(list(self.images.iterdir()) or list(self.records.iterdir()))

    def test_collision_rolls_back_only_own_files(self):
        occupied = self.images / "example-timeline-1.png"
        occupied.write_bytes(b"existing")
        with self.assertRaises(FileExistsError):
            self.read(self.rows)
        self.assertEqual(list(self.images.iterdir()), [occupied])
        self.assertEqual(occupied.read_bytes(), b"existing")
        self.assertFalse(list(self.records.iterdir()))


if __name__ == "__main__":
    unittest.main()
