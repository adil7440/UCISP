import { Document, Paragraph, TextRun, Table, TableRow, TableCell, HeadingLevel, AlignmentType, BorderStyle, WidthType, Packer, Header, Footer, PageNumber, NumberFormat, ShadingType } from './server/node_modules/docx/dist/index.mjs';
import fs from 'fs';
import path from 'path';

// Palette
export const COLOR = {
  PRIMARY: '1A365D',     // Deep Navy Blue
  SECONDARY: '2B6CB0',   // Steel Blue
  ACCENT: '319795',      // Teal Accent
  TEXT: '2D3748',        // Charcoal Dark Gray
  MUTED: '718096',       // Muted Gray
  BG_CODE: 'F7FAFC',     // Light Gray for code
  BORDER_CODE: 'CBD5E0', // Border Gray
  BG_TABLE_HDR: '1A365D',// Dark Header for tables
  BG_ZEBRA: 'F7FAFC',    // Light row for tables
  WHITE: 'FFFFFF',
};

// Common docx styling helpers
export const createHeading1 = (text) => new Paragraph({
  text,
  heading: HeadingLevel.HEADING_1,
  spacing: { before: 360, after: 140 },
});

export const createHeading2 = (text) => new Paragraph({
  text,
  heading: HeadingLevel.HEADING_2,
  spacing: { before: 260, after: 100 },
});

export const createHeading3 = (text) => new Paragraph({
  text,
  heading: HeadingLevel.HEADING_3,
  spacing: { before: 200, after: 80 },
});

export const createParagraph = (text, options = {}) => new Paragraph({
  spacing: { before: 60, after: 100, line: 276 },
  alignment: options.alignment || AlignmentType.LEFT,
  children: [
    new TextRun({
      text,
      font: 'Calibri',
      size: 22, // 11pt
      color: options.color || COLOR.TEXT,
      bold: options.bold || false,
      italics: options.italics || false,
    }),
  ],
});

export const createBullet = (boldPrefix, text) => new Paragraph({
  bullet: { level: 0 },
  spacing: { before: 40, after: 60, line: 260 },
  children: [
    new TextRun({
      text: boldPrefix ? `${boldPrefix}: ` : '',
      font: 'Calibri',
      size: 22,
      bold: true,
      color: COLOR.PRIMARY,
    }),
    new TextRun({
      text,
      font: 'Calibri',
      size: 22,
      color: COLOR.TEXT,
    }),
  ],
});

export const createCodeBlock = (codeString) => {
  const lines = codeString.trim().split('\n');
  return lines.map((line, idx) => new Paragraph({
    spacing: { before: 20, after: 20, line: 240 },
    shading: {
      type: ShadingType.CLEAR,
      fill: COLOR.BG_CODE,
    },
    children: [
      new TextRun({
        text: line.length === 0 ? ' ' : line,
        font: 'Consolas',
        size: 19, // 9.5pt
        color: '1A202C',
      }),
    ],
  }));
};

export const createCallout = (title, body) => new Paragraph({
  spacing: { before: 160, after: 160, line: 260 },
  shading: {
    type: ShadingType.CLEAR,
    fill: 'EBF8FF', // Light blue tint
  },
  border: {
    left: {
      color: COLOR.SECONDARY,
      space: 12,
      style: BorderStyle.SINGLE,
      size: 24, // 3pt left border
    },
  },
  children: [
    new TextRun({
      text: `[NOTE] ${title}\n`,
      bold: true,
      font: 'Calibri',
      size: 22,
      color: COLOR.PRIMARY,
    }),
    new TextRun({
      text: body,
      font: 'Calibri',
      size: 21,
      color: COLOR.TEXT,
    }),
  ],
});

export const createTable = (headers, rows) => {
  const tableRows = [];

  // Header row
  tableRows.push(
    new TableRow({
      tableHeader: true,
      children: headers.map(hdr => new TableCell({
        shading: { type: ShadingType.CLEAR, fill: COLOR.BG_TABLE_HDR },
        margins: { top: 120, bottom: 120, left: 140, right: 140 },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: hdr,
                bold: true,
                color: COLOR.WHITE,
                font: 'Calibri',
                size: 21,
              }),
            ],
          }),
        ],
      })),
    })
  );

  // Data rows
  rows.forEach((row, rIdx) => {
    const isZebra = rIdx % 2 === 1;
    tableRows.push(
      new TableRow({
        children: row.map((cellText, cIdx) => new TableCell({
          shading: isZebra ? { type: ShadingType.CLEAR, fill: COLOR.BG_ZEBRA } : undefined,
          margins: { top: 100, bottom: 100, left: 140, right: 140 },
          children: [
            new Paragraph({
              alignment: cIdx === 0 ? AlignmentType.LEFT : AlignmentType.LEFT,
              children: [
                new TextRun({
                  text: cellText,
                  font: 'Calibri',
                  size: 20,
                  color: COLOR.TEXT,
                }),
              ],
            }),
          ],
        })),
      })
    );
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: tableRows,
  });
};

export const createCoverPage = (engineNumber, engineName, subtitle, description) => {
  return [
    new Paragraph({ spacing: { before: 1200, after: 200 } }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: 'UNIFIED COLLEGE INFORMATION SEARCH PLATFORM (UCISP)',
          font: 'Calibri',
          size: 26,
          bold: true,
          color: COLOR.MUTED,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 100, after: 200 },
      children: [
        new TextRun({
          text: 'COMPREHENSIVE TECHNICAL ARCHITECTURE DOCUMENTATION',
          font: 'Calibri',
          size: 22,
          bold: true,
          color: COLOR.SECONDARY,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 400, after: 200 },
      children: [
        new TextRun({
          text: `ENGINE ${engineNumber}: ${engineName.toUpperCase()}`,
          font: 'Calibri',
          size: 40, // 20pt
          bold: true,
          color: COLOR.PRIMARY,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 100, after: 600 },
      children: [
        new TextRun({
          text: subtitle,
          font: 'Calibri',
          size: 28,
          italics: true,
          color: COLOR.SECONDARY,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 200, after: 600 },
      children: [
        new TextRun({
          text: `Version 1.0.0  |  Academic Year 2025-2026  |  Production Release`,
          font: 'Calibri',
          size: 20,
          color: COLOR.MUTED,
        }),
      ],
    }),
    new Paragraph({
      spacing: { before: 300, after: 300 },
      children: [
        new TextRun({
          text: 'Executive Abstract:',
          font: 'Calibri',
          size: 22,
          bold: true,
          color: COLOR.PRIMARY,
        }),
      ],
    }),
    new Paragraph({
      spacing: { before: 60, after: 800, line: 280 },
      children: [
        new TextRun({
          text: description,
          font: 'Calibri',
          size: 22,
          color: COLOR.TEXT,
        }),
      ],
    }),
    new Paragraph({
      pageBreakBefore: true,
    }),
  ];
};
