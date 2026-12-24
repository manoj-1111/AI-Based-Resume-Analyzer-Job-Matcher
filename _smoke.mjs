import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import fs from 'fs';

async function makePdf() {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let page = doc.addPage([595, 842]);
  const { height } = page.getSize();
  let y = height - 50;
  const draw = (text, size=10, f=font, color=rgb(0,0,0)) => {
    page.drawText(text, { x: 50, y, size, font: f, color });
    y -= size + 6;
  };
  draw('JOHN DOE', 20, bold);
  draw('john.doe@example.com | +1 555-123-4567 | Bengaluru, India');
  draw('LinkedIn: linkedin.com/in/johndoe | GitHub: github.com/johndoe');
  y -= 6;
  draw('PROFESSIONAL SUMMARY', 12, bold);
  draw('Software developer with 2 years of experience building web applications using Python, React, and SQL.');
  draw('Passionate about building scalable products and learning new technologies.');
  y -= 6;
  draw('SKILLS', 12, bold);
  draw('Python, JavaScript, React, Node.js, SQL, PostgreSQL, Git, HTML, CSS, Flask, REST API, Docker');
  y -= 6;
  draw('EXPERIENCE', 12, bold);
  draw('Software Developer | TechNova Solutions | Jan 2023 - Present', 10, bold);
  draw('- Built REST APIs using Python and Flask serving 10,000+ users');
  draw('- Developed React frontend components improving page load time by 30%');
  draw('- Collaborated with a team of 5 engineers using Git and Agile practices');
  y -= 4;
  draw('Intern | WebWorks | Jun 2022 - Dec 2022', 10, bold);
  draw('- Created dashboard pages using React and SQL');
  draw('- Automated data reports using Python scripts, saving 5 hours per week');
  y -= 6;
  draw('EDUCATION', 12, bold);
  draw('B.Tech in Computer Science, ABC University, 2022');
  y -= 6;
  draw('PROJECTS', 12, bold);
  draw('Job Portal App - Built a full-stack job portal using React, Node.js, and PostgreSQL.');
  draw('Resume Parser - Developed a Python script to extract skills from resumes using NLP.');
  y -= 6;
  draw('CERTIFICATIONS', 12, bold);
  draw('AWS Cloud Practitioner');
  draw('Python for Everybody - Coursera');
  y -= 6;
  draw('LANGUAGES', 12, bold);
  draw('English, Hindi');
  const bytes = await doc.save();
  fs.writeFileSync('/tmp/test_resume.pdf', bytes);
  console.log('pdf created', bytes.length);
}

makePdf().catch(e => { console.error(e); process.exit(1); });
