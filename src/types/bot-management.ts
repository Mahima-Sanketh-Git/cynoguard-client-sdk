export interface BotSignals {
  ua: string;
  sessionId:string,
  webdriver: boolean;
  languages: readonly string[];
  platform: string;
  isHeadless: boolean;
  hardwareConcurrency: number;
  canvasFp: string;
  mem:number,
  ts: number,
  canvas:boolean,
  webgl:boolean,
  webglFp?:{vendor?:string,render?:string} | string
}

