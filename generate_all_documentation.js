import fs from 'fs';
import path from 'path';
import { Document, Paragraph, TextRun, HeadingLevel, AlignmentType, Packer, Header, Footer, PageNumber, NumberFormat } from './server/node_modules/docx/dist/index.mjs';
import { COLOR, createHeading1, createHeading2, createHeading3, createParagraph, createBullet, createCodeBlock, createCallout, createTable, createCoverPage } from './doc_builder_helper.js';

import { engine1Data } from './doc_engine1_content.js';
import { engine2Data } from './doc_engine2_content.js';
import { engine3Data } from './doc_engine3_content.js';
import { engine4Data } from './doc_engine4_content.js';

const engines = [engine1Data, engine2Data, engine3Data, engine4Data];
const outputDir = path.resolve('Project_Technical_Documentation');

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// Convert section content string into docx elements
const parseSectionContentToDocx = (text) => {
  const elements = [];
  const lines = text.split('\n');
  let inCodeBlock = false;
  let codeBuffer = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        // End of code block
        elements.push(...createCodeBlock(codeBuffer.join('\n')));
        codeBuffer = [];
        inCodeBlock = false;
      } else {
        // Start of code block
        inCodeBlock = true;
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(line);
      continue;
    }

    const trimmed = line.trim();
    if (!trimmed) {
      continue;
    }

    // Subheading detection (e.g. "4.1 Priority Scheduling" or "10.1 Priority Queue Sorting Algorithm")
    if (/^\d+\.\d+\s+/.test(trimmed)) {
      elements.push(createHeading2(trimmed));
      continue;
    }

    // Heading 3 detection (e.g. "- What it is:" or "1. The Producer Phase:")
    if (/^[A-Za-z0-9\s]+\:\s*$/.test(trimmed) || /^\d+\.\s+[A-Za-z0-9\s]+:/.test(trimmed)) {
      elements.push(createHeading3(trimmed));
      continue;
    }

    // Bullet points (e.g. "- Text" or "1. Text" or "• Text")
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const bulletContent = trimmed.substring(2);
      if (bulletContent.includes(':')) {
        const [prefix, ...rest] = bulletContent.split(':');
        elements.push(createBullet(prefix.trim(), rest.join(':').trim()));
      } else {
        elements.push(createBullet('', bulletContent));
      }
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const match = trimmed.match(/^(\d+\.)\s+(.*)$/);
      if (match) {
        elements.push(createBullet(match[1], match[2]));
        continue;
      }
    }

    // ASCII Diagrams detection
    if (trimmed.includes('┌─') || trimmed.includes('│') || trimmed.includes('└──') || trimmed.includes('──►')) {
      elements.push(new Paragraph({
        spacing: { before: 20, after: 20, line: 220 },
        children: [
          new TextRun({
            text: line,
            font: 'Consolas',
            size: 18,
            color: '1A365D',
          }),
        ],
      }));
      continue;
    }

    // Normal paragraph
    elements.push(createParagraph(trimmed));
  }

  if (codeBuffer.length > 0) {
    elements.push(...createCodeBlock(codeBuffer.join('\n')));
  }

  return elements;
};

// Generate Markdown file
const generateMarkdownFile = (engine) => {
  let md = `# ${engine.engineName}\n\n`;
  md += `## ${engine.subtitle}\n\n`;
  md += `**Platform**: Unified College Information Search Platform (UCISP)  \n`;
  md += `**Document Type**: Complete Technical Architecture & Implementation Documentation  \n`;
  md += `**Academic Year**: 2025-2026 | Version 1.0.0 Production Release  \n\n`;
  md += `---\n\n`;
  md += `### Executive Abstract\n\n${engine.abstract}\n\n`;
  md += `---\n\n`;
  md += `## Table of Contents\n\n`;

  engine.sections.forEach(sec => {
    const slug = sec.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    md += `${sec.num}. [${sec.title}](#${sec.num}-${slug})\n`;
  });

  md += `\n---\n\n`;

  engine.sections.forEach(sec => {
    md += `## ${sec.num}. ${sec.title}\n\n`;
    md += `${sec.content}\n\n`;
    md += `---\n\n`;
  });

  md += `\n### References and System Documentation\n\n`;
  md += `1. UCISP Architecture Guide and Core Engine Specifications, Department of Computer Science & Engineering, 2025-2026.\n`;
  md += `2. MongoDB WiredTiger Storage Engine Concurrency and Transactional Model Documentation.\n`;
  md += `3. RFC 7519: JSON Web Token (JWT) Architecture and Security Best Practices.\n`;
  md += `4. Socket.IO Real-Time Engine Specification and Transport Fallbacks.\n`;

  const targetPath = path.join(outputDir, engine.fileNameMd);
  fs.writeFileSync(targetPath, md, 'utf8');
  console.log(`[MD] Generated: ${targetPath}`);
};

// Generate DOCX file
const generateDocxFile = async (engine) => {
  const children = [];

  // 1. Cover Page
  children.push(...createCoverPage(engine.engineNumber, engine.engineName, engine.subtitle, engine.abstract));

  // 2. Table of Contents
  children.push(createHeading1('Table of Contents'));
  children.push(createParagraph('This document contains the comprehensive, authoritative technical documentation across the following 15 academic chapters:'));

  const tocHeaders = ['Chapter', 'Section Title', 'Focus & Core Deliverable'];
  const tocRows = engine.sections.map(sec => [
    `Chapter ${sec.num}`,
    sec.title,
    sec.content.split('\n')[0].substring(0, 75) + '...'
  ]);
  children.push(createTable(tocHeaders, tocRows));

  children.push(new Paragraph({
    pageBreakBefore: true,
  }));

  // 3. Numbered Chapters (1 to 15)
  engine.sections.forEach((sec, idx) => {
    children.push(createHeading1(`${sec.num}. ${sec.title}`));
    const parsedElements = parseSectionContentToDocx(sec.content);
    children.push(...parsedElements);

    // Page break after major sections (e.g. Chapter 4, 7, 11) for cleaner reading
    if (['4', '7', '11'].includes(sec.num)) {
      children.push(new Paragraph({ pageBreakBefore: true }));
    } else {
      children.push(new Paragraph({ spacing: { before: 100, after: 100 } }));
    }
  });

  // References section
  children.push(createHeading1('16. References'));
  children.push(createBullet('1', 'UCISP Software Architecture Specification, 5th Sem Computer Science & Engineering, 2025-2026.'));
  children.push(createBullet('2', 'Silberschatz, Galvin, Gagne. Operating System Concepts, 10th Edition, Wiley.'));
  children.push(createBullet('3', 'Elmasri and Navathe. Fundamentals of Database Systems, 7th Edition, Pearson.'));
  children.push(createBullet('4', 'Cormen, Leiserson, Rivest, Stein. Introduction to Algorithms (CLRS), 3rd Edition, MIT Press.'));
  children.push(createBullet('5', 'IETF RFC 7519: JSON Web Token (JWT) Standard.'));

  // Build Document
  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1440,    // 1 inch
              bottom: 1440, // 1 inch
              left: 1440,   // 1 inch
              right: 1440,  // 1 inch
            },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: `UCISP — ${engine.engineName} | Technical Documentation`,
                    font: 'Calibri',
                    size: 18,
                    italics: true,
                    color: COLOR.MUTED,
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: 'Page ',
                    font: 'Calibri',
                    size: 18,
                    color: COLOR.MUTED,
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    font: 'Calibri',
                    size: 18,
                    bold: true,
                    color: COLOR.PRIMARY,
                  }),
                  new TextRun({
                    text: ' of ',
                    font: 'Calibri',
                    size: 18,
                    color: COLOR.MUTED,
                  }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    font: 'Calibri',
                    size: 18,
                    bold: true,
                    color: COLOR.PRIMARY,
                  }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  const targetPath = path.join(outputDir, engine.fileNameDocx);
  fs.writeFileSync(targetPath, buffer);
  console.log(`[DOCX] Generated: ${targetPath} (${(buffer.length / 1024).toFixed(1)} KB)`);
};

// Orchestrate All
const main = async () => {
  console.log('===============================================================');
  console.log('   GENERATING COMPLETE TECHNICAL DOCUMENTATION FOR 4 ENGINES   ');
  console.log('===============================================================\n');

  for (const engine of engines) {
    console.log(`\nProcessing Engine ${engine.engineNumber}: ${engine.engineName}...`);
    generateMarkdownFile(engine);
    await generateDocxFile(engine);
  }

  console.log('\n===============================================================');
  console.log('   ALL 4 ENGINES DOCUMENTED (.DOCX & .MD) SUCCESSFULLY!        ');
  console.log('===============================================================\n');
};

main().catch(err => {
  console.error('Generation failed:', err);
  process.exit(1);
});
