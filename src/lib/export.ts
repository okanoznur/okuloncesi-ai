import { Document, Packer, Paragraph, HeadingLevel, TextRun } from "docx";
import { NOTICE, Plan, SOURCES } from "./plans";
export async function downloadWord(plan: Plan) {
  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({ text: plan.title, heading: HeadingLevel.TITLE }),
          new Paragraph({
            text: `${plan.input.date} · ${plan.input.age} · ${plan.input.area} · ${plan.input.duration} dk · ${plan.input.children} çocuk`,
          }),
          new Paragraph({
            children: [
              new TextRun({
                text:
                  plan.mode === "demo"
                    ? "DEMO — şablon tabanlı örnek"
                    : "AI tarafından üretilmiş taslak",
                bold: true,
              }),
            ],
          }),
          new Paragraph(NOTICE),
          ...plan.sections.flatMap((section) => [
            new Paragraph({
              text: section.heading,
              heading: HeadingLevel.HEADING_1,
            }),
            ...section.body.split("\n").map((text) => new Paragraph(text)),
          ]),
          new Paragraph({
            text: "Resmî başvuru kaynakları",
            heading: HeadingLevel.HEADING_1,
          }),
          ...SOURCES.map(
            (source) => new Paragraph(`${source.title}: ${source.url}`),
          ),
        ],
      },
    ],
  });
  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const anchor = window.document.createElement("a");
  anchor.href = url;
  anchor.download = "okuloncesi-plan.docx";
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
