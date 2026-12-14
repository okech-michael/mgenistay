import { Request, Response } from 'express';
import { createApp } from './src/main';

let appPromise: ReturnType<typeof createApp> | undefined;

export default async function handler(request: Request, response: Response) {
  appPromise ??= createApp().then(async (app) => {
    await app.init();
    return app;
  });
  const app = await appPromise;
  const expressApp = app.getHttpAdapter().getInstance();
  return expressApp(request, response);
}
