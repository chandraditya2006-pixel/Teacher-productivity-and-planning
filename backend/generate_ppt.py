from pptx import Presentation
import sys

lesson_text = sys.argv[1]

prs = Presentation()

sections = lesson_text.split("===")

for section in sections:
    slide_layout = prs.slide_layouts[1]
    slide = prs.slides.add_slide(slide_layout)

    title = slide.shapes.title
    content = slide.placeholders[1]

    lines = section.strip().split("\n")

    if len(lines) > 0:
        title.text = lines[0]

    if len(lines) > 1:
        content.text = "\n".join(lines[1:])

prs.save("lesson_slides.pptx")

print("PPT Generated Successfully")