// expect: @angular-eslint/component-selector
import { Component } from './decorators.js';

@Component({ selector: 'my-root', template: '<p>Hi</p>' })
export class Root {}
