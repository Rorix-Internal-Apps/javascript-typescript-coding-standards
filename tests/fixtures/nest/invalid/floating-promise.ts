// expect: @typescript-eslint/no-floating-promises
async function bootstrap(): Promise<void> {
  await Promise.resolve();
}

bootstrap();
