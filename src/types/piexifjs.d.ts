declare module "piexifjs" {
  export interface ExifDict {
    "0th"?: Record<number, string | number | number[] | [number, number] | [number, number][]>;
    Exif?: Record<number, string | number | number[] | [number, number] | [number, number][]>;
    GPS?: Record<number, string | number | number[] | [number, number] | [number, number][]>;
    Interop?: Record<number, string | number | number[] | [number, number] | [number, number][]>;
    "1st"?: Record<number, string | number | number[] | [number, number] | [number, number][]>;
    thumbnail?: string | null;
  }

  export const ImageIFD: {
    ImageDescription: number;
    Artist: number;
    Rating: number;
    RatingPercent: number;
    XPTitle: number;
    XPComment: number;
    XPAuthor: number;
    XPKeywords: number;
    XPSubject: number;
    [key: string]: number;
  };

  export const TAGS: {
    Image: Record<number, { name: string; type: string }>;
    [key: string]: Record<number, { name: string; type: string }>;
  };

  export function dump(exifObj: ExifDict): string;
  export function insert(exifBytes: string, imageBytes: string): string;
  export function load(imageBytes: string): ExifDict;
  export function remove(imageBytes: string): string;
}
