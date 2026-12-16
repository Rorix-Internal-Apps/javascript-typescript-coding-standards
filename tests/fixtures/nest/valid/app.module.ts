import { Injectable, Module } from './decorators.js';

@Injectable()
export class AppService {
  getHello(input: any): string {
    return `Hello ${String(input)}`;
  }
}

@Module({ providers: [AppService] })
export class AppModule {}
