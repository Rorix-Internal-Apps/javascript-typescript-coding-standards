// expect: @angular-eslint/no-output-on-prefix
import { Component, Output } from './decorators.js';

@Component({ selector: 'app-field', template: '<p>Field</p>' })
export class Field {
  @Output() readonly onChange = { emit: (value: string): string => value };
}
