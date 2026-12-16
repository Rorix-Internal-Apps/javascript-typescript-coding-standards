// Stand-ins for @nestjs/common decorators, so the fixture needs no dependencies.
export const Module = (metadata: object): ClassDecorator => (target) => {
  Reflect.set(target, 'module', metadata);
};
export const Injectable = (): ClassDecorator => () => undefined;
