declare module 'page-flip' {
  export interface IFlipSetting {
    width?: number;
    height?: number;
    size?: 'fixed' | 'stretch';
    minWidth?: number;
    maxWidth?: number;
    minHeight?: number;
    maxHeight?: number;
    maxShadowOpacity?: number;
    showCover?: boolean;
    mobileScrollSupport?: boolean;
    drawShadow?: boolean;
    flippingTime?: number;
    usePortrait?: boolean;
    startPage?: number;
    autoSize?: boolean;
    useMouseEvents?: boolean;
    swipeDistance?: number;
    showPageCorners?: boolean;
    disableFlipByClick?: boolean;
  }

  export class PageFlip {
    constructor(element: HTMLElement, setting: IFlipSetting);
    loadFromHTML(items: NodeListOf<HTMLElement> | HTMLElement[]): void;
    flipNext(): void;
    flipPrev(): void;
    flip(pageNum: number, corner?: string): void;
    turnToPage(pageNum: number): void;
    getPageCount(): number;
    getCurrentPageIndex(): number;
    on(eventType: string, callback: (e: any) => void): void;
    off(eventType: string, callback: (e: any) => void): void;
    destroy(): void;
  }
}
