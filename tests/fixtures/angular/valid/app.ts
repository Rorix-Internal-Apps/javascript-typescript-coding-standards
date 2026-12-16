// Mentions @angular/core, so angular-eslint also lints the inline template below.
import { Component, Output } from './decorators.js';

@Component({ selector: 'app-root', templateUrl: './app.html' })
export class App {
  title = 'Fixture';
  @Output() readonly changed = { emit: (value: string): string => value };
}

@Component({ selector: 'app-badge', template: '<span class="badge">{{ label }}</span>' })
export class Badge {
  label = 'New';
}
