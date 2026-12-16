// Stand-ins for @angular/core decorators (angular-eslint matches them by name), so the fixture needs no dependencies.
export const Component = (meta: { selector: string; template?: string; templateUrl?: string }): ClassDecorator => (target) => {
  Reflect.set(target, 'component', meta);
};
export const Output = (): PropertyDecorator => () => undefined;
