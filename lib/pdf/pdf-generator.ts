import jsPDF from 'jspdf';
import 'jspdf-autotable';

export interface PDFConfig {
  orientation: 'portrait' | 'landscape';
  unit: 'mm' | 'pt' | 'in';
  format: 'a4' | 'letter';
  compress: boolean;
}

export interface PageMargins {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface PDFColors {
  primary: string;
  secondary: string;
  accent: string;
  text: string;
  lightGray: string;
  darkGray: string;
}

export class PDFGenerator {
  private doc: jsPDF;
  private currentPage: number = 1;
  private yPosition: number;
  private margins: PageMargins;
  private colors: PDFColors;
  private pageHeight: number;
  private pageWidth: number;

  constructor(config: Partial<PDFConfig> = {}) {
    const defaultConfig: PDFConfig = {
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
      ...config,
    };

    this.doc = new jsPDF(defaultConfig);
    this.pageHeight = this.doc.internal.pageSize.getHeight();
    this.pageWidth = this.doc.internal.pageSize.getWidth();

    this.margins = {
      top: 20,
      right: 20,
      bottom: 20,
      left: 20,
    };

    this.colors = {
      primary: '#8B5CF6', // Purple
      secondary: '#EC4899', // Pink
      accent: '#3B82F6', // Blue
      text: '#1F2937',
      lightGray: '#F3F4F6',
      darkGray: '#6B7280',
    };

    this.yPosition = this.margins.top;
  }

  // Header with logo and baby info
  addHeader(title: string, subtitle?: string, logoDataUrl?: string) {
    const headerHeight = 25;

    // Background color for header
    this.doc.setFillColor(this.hexToRgb(this.colors.primary));
    this.doc.rect(0, 0, this.pageWidth, headerHeight, 'F');

    // Logo (if provided)
    if (logoDataUrl) {
      try {
        this.doc.addImage(logoDataUrl, 'PNG', this.margins.left, 5, 15, 15);
      } catch (error) {
        console.error('Error adding logo:', error);
      }
    }

    // Title
    this.doc.setTextColor(255, 255, 255);
    this.doc.setFontSize(18);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text(title, logoDataUrl ? this.margins.left + 20 : this.margins.left, 12);

    // Subtitle
    if (subtitle) {
      this.doc.setFontSize(10);
      this.doc.setFont('helvetica', 'normal');
      this.doc.text(subtitle, logoDataUrl ? this.margins.left + 20 : this.margins.left, 18);
    }

    // Reset text color
    this.doc.setTextColor(this.hexToRgb(this.colors.text));
    this.yPosition = headerHeight + 10;
  }

  // Footer with page numbers
  addFooter(customText?: string) {
    const footerY = this.pageHeight - 15;

    this.doc.setFontSize(8);
    this.doc.setFont('helvetica', 'normal');
    this.doc.setTextColor(this.hexToRgb(this.colors.darkGray));

    // Page number
    const pageText = `Page ${this.currentPage}`;
    const pageTextWidth = this.doc.getTextWidth(pageText);
    this.doc.text(pageText, this.pageWidth - this.margins.right - pageTextWidth, footerY);

    // Custom text (left side)
    if (customText) {
      this.doc.text(customText, this.margins.left, footerY);
    }

    // Centered text
    const centerText = 'Généré par Baby Amalia';
    const centerTextWidth = this.doc.getTextWidth(centerText);
    this.doc.text(centerText, (this.pageWidth - centerTextWidth) / 2, footerY);

    this.doc.setTextColor(this.hexToRgb(this.colors.text));
  }

  // Section header
  addSectionHeader(title: string, icon?: string) {
    this.checkPageBreak(15);

    const sectionY = this.yPosition;

    // Background
    this.doc.setFillColor(this.hexToRgb(this.colors.lightGray));
    this.doc.rect(this.margins.left, sectionY - 2, this.pageWidth - this.margins.left - this.margins.right, 10, 'F');

    // Icon
    if (icon) {
      this.doc.setFontSize(12);
      this.doc.text(icon, this.margins.left + 2, sectionY + 5);
    }

    // Title
    this.doc.setFontSize(14);
    this.doc.setFont('helvetica', 'bold');
    this.doc.setTextColor(this.hexToRgb(this.colors.primary));
    this.doc.text(title, this.margins.left + (icon ? 10 : 2), sectionY + 5);

    this.doc.setTextColor(this.hexToRgb(this.colors.text));
    this.doc.setFont('helvetica', 'normal');
    this.yPosition += 15;
  }

  // Add text with word wrap
  addText(text: string, fontSize: number = 10, bold: boolean = false) {
    this.checkPageBreak(10);

    this.doc.setFontSize(fontSize);
    this.doc.setFont('helvetica', bold ? 'bold' : 'normal');

    const maxWidth = this.pageWidth - this.margins.left - this.margins.right;
    const lines = this.doc.splitTextToSize(text, maxWidth);

    lines.forEach((line: string) => {
      this.checkPageBreak(5);
      this.doc.text(line, this.margins.left, this.yPosition);
      this.yPosition += 5;
    });

    this.yPosition += 2;
  }

  // Add bullet point list
  addBulletList(items: string[], bulletChar: string = '•') {
    this.checkPageBreak(items.length * 6);

    this.doc.setFontSize(10);

    items.forEach(item => {
      this.checkPageBreak(6);
      this.doc.text(bulletChar, this.margins.left + 2, this.yPosition);

      const maxWidth = this.pageWidth - this.margins.left - this.margins.right - 10;
      const lines = this.doc.splitTextToSize(item, maxWidth);

      lines.forEach((line: string, index: number) => {
        this.doc.text(line, this.margins.left + 8, this.yPosition);
        if (index < lines.length - 1) {
          this.yPosition += 5;
          this.checkPageBreak(5);
        }
      });

      this.yPosition += 6;
    });
  }

  // Add key-value pairs
  addKeyValuePairs(pairs: Array<{ key: string; value: string }>) {
    this.checkPageBreak(pairs.length * 6);

    this.doc.setFontSize(10);

    pairs.forEach(({ key, value }) => {
      this.checkPageBreak(6);

      // Key (bold)
      this.doc.setFont('helvetica', 'bold');
      this.doc.text(key + ':', this.margins.left, this.yPosition);

      // Value (normal)
      this.doc.setFont('helvetica', 'normal');
      const keyWidth = this.doc.getTextWidth(key + ': ');
      this.doc.text(value, this.margins.left + keyWidth, this.yPosition);

      this.yPosition += 6;
    });
  }

  // Add image
  addImage(imageData: string, width: number, height: number, caption?: string) {
    this.checkPageBreak(height + (caption ? 10 : 5));

    try {
      const x = (this.pageWidth - width) / 2; // Center image
      this.doc.addImage(imageData, 'PNG', x, this.yPosition, width, height);
      this.yPosition += height + 5;

      if (caption) {
        this.doc.setFontSize(9);
        this.doc.setFont('helvetica', 'italic');
        this.doc.setTextColor(this.hexToRgb(this.colors.darkGray));

        const captionWidth = this.doc.getTextWidth(caption);
        this.doc.text(caption, (this.pageWidth - captionWidth) / 2, this.yPosition);

        this.doc.setTextColor(this.hexToRgb(this.colors.text));
        this.doc.setFont('helvetica', 'normal');
        this.yPosition += 10;
      }
    } catch (error) {
      console.error('Error adding image:', error);
    }
  }

  // Add table
  addTable(headers: string[], rows: string[][]) {
    this.checkPageBreak(30);

    (this.doc as any).autoTable({
      head: [headers],
      body: rows,
      startY: this.yPosition,
      margin: { left: this.margins.left, right: this.margins.right },
      styles: {
        fontSize: 9,
        cellPadding: 3,
      },
      headStyles: {
        fillColor: this.hexToRgb(this.colors.primary),
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      alternateRowStyles: {
        fillColor: this.hexToRgb(this.colors.lightGray),
      },
      didDrawPage: (data: any) => {
        if (data.pageNumber > this.currentPage) {
          this.currentPage = data.pageNumber;
        }
      },
    });

    this.yPosition = (this.doc as any).lastAutoTable.finalY + 10;
  }

  // Add spacing
  addSpacing(height: number = 5) {
    this.yPosition += height;
    this.checkPageBreak(5);
  }

  // Add horizontal line
  addHorizontalLine() {
    this.checkPageBreak(5);

    this.doc.setDrawColor(this.hexToRgb(this.colors.lightGray));
    this.doc.setLineWidth(0.5);
    this.doc.line(
      this.margins.left,
      this.yPosition,
      this.pageWidth - this.margins.right,
      this.yPosition
    );

    this.yPosition += 5;
  }

  // Check if we need a page break
  private checkPageBreak(requiredSpace: number) {
    if (this.yPosition + requiredSpace > this.pageHeight - this.margins.bottom - 15) {
      this.addPageBreak();
    }
  }

  // Add new page
  addPageBreak() {
    this.addFooter();
    this.doc.addPage();
    this.currentPage++;
    this.yPosition = this.margins.top;
  }

  // Helper: Convert hex to RGB
  private hexToRgb(hex: string): [number, number, number] {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)]
      : [0, 0, 0];
  }

  // Get current Y position
  getYPosition(): number {
    return this.yPosition;
  }

  // Set Y position
  setYPosition(y: number) {
    this.yPosition = y;
  }

  // Save PDF
  save(filename: string) {
    this.addFooter();
    this.doc.save(filename);
  }

  // Get PDF as blob
  getBlob(): Blob {
    this.addFooter();
    return this.doc.output('blob');
  }

  // Get PDF as data URL
  getDataUrl(): string {
    this.addFooter();
    return this.doc.output('dataurlstring');
  }

  // Get the jsPDF instance for advanced usage
  getDoc(): jsPDF {
    return this.doc;
  }
}
