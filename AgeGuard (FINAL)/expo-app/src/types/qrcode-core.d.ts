declare module 'qrcode/lib/core/qrcode' {
  export interface QRBitMatrix {
    size: number;
    get(row: number, col: number): number;
  }

  export interface QRCodeData {
    modules: QRBitMatrix;
    version: number;
  }

  export function create(
    data: string,
    options?: { errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H' }
  ): QRCodeData;
}
