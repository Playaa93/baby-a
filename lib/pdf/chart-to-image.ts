import html2canvas from 'html2canvas';

export interface ChartExportOptions {
  backgroundColor?: string;
  scale?: number;
  quality?: number;
  width?: number;
  height?: number;
}

export class ChartToImage {
  /**
   * Convert a chart element to PNG data URL
   * @param elementId - ID of the chart container element
   * @param options - Export options
   * @returns Promise with PNG data URL
   */
  static async convertChartToPNG(
    elementId: string,
    options: ChartExportOptions = {}
  ): Promise<string> {
    const element = document.getElementById(elementId);

    if (!element) {
      throw new Error(`Element with ID "${elementId}" not found`);
    }

    const defaultOptions: Required<ChartExportOptions> = {
      backgroundColor: '#ffffff',
      scale: 2,
      quality: 0.95,
      width: 800,
      height: 400,
      ...options,
    };

    try {
      const canvas = await html2canvas(element, {
        backgroundColor: defaultOptions.backgroundColor,
        scale: defaultOptions.scale,
        useCORS: true,
        allowTaint: true,
        logging: false,
        width: defaultOptions.width,
        height: defaultOptions.height,
      });

      return canvas.toDataURL('image/png', defaultOptions.quality);
    } catch (error) {
      console.error('Error converting chart to image:', error);
      throw error;
    }
  }

  /**
   * Convert multiple charts to PNG data URLs
   * @param elementIds - Array of chart container IDs
   * @param options - Export options
   * @returns Promise with array of PNG data URLs
   */
  static async convertMultipleCharts(
    elementIds: string[],
    options: ChartExportOptions = {}
  ): Promise<string[]> {
    const promises = elementIds.map(id => this.convertChartToPNG(id, options));
    return Promise.all(promises);
  }

  /**
   * Create a temporary chart element for export
   * @param chartComponent - React component to render
   * @returns Promise with PNG data URL
   */
  static async createTemporaryChart(
    renderChart: (container: HTMLElement) => void,
    options: ChartExportOptions = {}
  ): Promise<string> {
    // Create temporary container
    const container = document.createElement('div');
    container.style.position = 'absolute';
    container.style.left = '-9999px';
    container.style.top = '-9999px';
    container.style.width = `${options.width || 800}px`;
    container.style.height = `${options.height || 400}px`;
    document.body.appendChild(container);

    try {
      // Render chart
      renderChart(container);

      // Wait for chart to render
      await new Promise(resolve => setTimeout(resolve, 500));

      // Convert to image
      const canvas = await html2canvas(container, {
        backgroundColor: options.backgroundColor || '#ffffff',
        scale: options.scale || 2,
        useCORS: true,
        allowTaint: true,
        logging: false,
      });

      return canvas.toDataURL('image/png', options.quality || 0.95);
    } finally {
      // Clean up
      document.body.removeChild(container);
    }
  }

  /**
   * Export Recharts component to PNG
   * @param chartRef - Reference to Recharts component
   * @param options - Export options
   * @returns Promise with PNG data URL
   */
  static async exportRechartsComponent(
    chartRef: React.RefObject<any>,
    options: ChartExportOptions = {}
  ): Promise<string> {
    if (!chartRef.current) {
      throw new Error('Chart reference is not available');
    }

    const container = chartRef.current.container;

    if (!container) {
      throw new Error('Chart container not found');
    }

    const defaultOptions: Required<ChartExportOptions> = {
      backgroundColor: '#ffffff',
      scale: 2,
      quality: 0.95,
      width: 800,
      height: 400,
      ...options,
    };

    const canvas = await html2canvas(container, {
      backgroundColor: defaultOptions.backgroundColor,
      scale: defaultOptions.scale,
      useCORS: true,
      allowTaint: true,
      logging: false,
    });

    return canvas.toDataURL('image/png', defaultOptions.quality);
  }

  /**
   * Create a growth chart image from data points
   * @param data - Array of data points {date, weight, height}
   * @param options - Export options
   * @returns Promise with PNG data URL
   */
  static async createGrowthChartImage(
    data: Array<{ date: string; weight?: number; height?: number }>,
    options: ChartExportOptions = {}
  ): Promise<string> {
    const width = options.width || 800;
    const height = options.height || 400;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('Could not get canvas context');
    }

    // Background
    ctx.fillStyle = options.backgroundColor || '#ffffff';
    ctx.fillRect(0, 0, width, height);

    // Grid
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 10; i++) {
      const y = (height / 10) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Draw weight line
    if (data.some(d => d.weight)) {
      ctx.strokeStyle = '#8B5CF6';
      ctx.lineWidth = 2;
      ctx.beginPath();

      const weights = data.filter(d => d.weight).map(d => d.weight!);
      const maxWeight = Math.max(...weights);
      const minWeight = Math.min(...weights);
      const weightRange = maxWeight - minWeight || 1;

      data.forEach((point, index) => {
        if (point.weight) {
          const x = (width / (data.length - 1)) * index;
          const y = height - ((point.weight - minWeight) / weightRange) * height * 0.8 - height * 0.1;

          if (index === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
      });

      ctx.stroke();
    }

    // Draw height line
    if (data.some(d => d.height)) {
      ctx.strokeStyle = '#EC4899';
      ctx.lineWidth = 2;
      ctx.beginPath();

      const heights = data.filter(d => d.height).map(d => d.height!);
      const maxHeight = Math.max(...heights);
      const minHeight = Math.min(...heights);
      const heightRange = maxHeight - minHeight || 1;

      data.forEach((point, index) => {
        if (point.height) {
          const x = (width / (data.length - 1)) * index;
          const y = height - ((point.height - minHeight) / heightRange) * height * 0.8 - height * 0.1;

          if (index === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
      });

      ctx.stroke();
    }

    // Legend
    ctx.font = '14px Arial';
    ctx.fillStyle = '#8B5CF6';
    ctx.fillRect(20, 20, 20, 3);
    ctx.fillStyle = '#1F2937';
    ctx.fillText('Poids', 45, 25);

    ctx.fillStyle = '#EC4899';
    ctx.fillRect(120, 20, 20, 3);
    ctx.fillStyle = '#1F2937';
    ctx.fillText('Taille', 145, 25);

    return canvas.toDataURL('image/png', options.quality || 0.95);
  }

  /**
   * Download image data URL as file
   * @param dataUrl - PNG data URL
   * @param filename - Filename for download
   */
  static downloadImage(dataUrl: string, filename: string = 'chart.png') {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  /**
   * Convert data URL to blob
   * @param dataUrl - PNG data URL
   * @returns Blob
   */
  static dataUrlToBlob(dataUrl: string): Blob {
    const arr = dataUrl.split(',');
    const mime = arr[0].match(/:(.*?);/)![1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);

    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }

    return new Blob([u8arr], { type: mime });
  }
}
