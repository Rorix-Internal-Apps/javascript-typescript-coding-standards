// expect: @angular-eslint/template/banana-in-box
// angular-eslint only extracts inline templates from files that mention @angular/core (real components import it).
import { Component } from './decorators.js';

@Component({ selector: 'app-search', template: '<input ([ngModel])="query" />' })
export class Search {
  query = '';
}
