import { Global, Module } from '@nestjs/common';
import { FsService } from './fs.service.js';
import { LoggerService } from './logger.service.js';
import { ProcessService } from './process.service.js';
import { PromptService } from './prompt.service.js';

const services = [FsService, ProcessService, LoggerService, PromptService];

@Global()
@Module({ providers: services, exports: services })
export class CoreModule {}
