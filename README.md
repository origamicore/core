# OrigamiCore

OrigamiCore is a TypeScript framework for organizing applications into modules and services. `@origamicore/core` provides module lifecycle management, service registration and dispatch, model validation, and optional RabbitMQ-based routing. Companion packages provide HTTP and WebSocket endpoints, database integrations, and project tooling.

## Packages

| Package | Purpose |
| --- | --- |
| [`@origamicore/core`](https://www.npmjs.com/package/@origamicore/core) | Modules, routing, decorators, and model validation |
| [`@origamicore/endpoint`](https://www.npmjs.com/package/@origamicore/endpoint) | Express, Bun, and WebSocket entry points, sessions, and authorization |
| [`@origamicore/cli`](https://www.npmjs.com/package/@origamicore/cli) | Project and module generation and development tools |
| [`@origamicore/mongo`](https://www.npmjs.com/package/@origamicore/mongo) | MongoDB integration |
| [`@origamicore/orm`](https://www.npmjs.com/package/@origamicore/orm) | Sequelize-based ORM integration |

Each package has its own repository, version, configuration, and compatibility requirements. This README describes the source in the **core** repository. For an HTTP server or database integration, consult the corresponding package's README and verify the installed package versions together.

## Requirements and installation

Install Node.js and npm, then add core and TypeScript to your project.

```sh
npm install @origamicore/core typescript reflect-metadata
npm install --save-dev @types/node
```

The decorators use TypeScript's legacy decorator support and emitted type metadata. Configure your `tsconfig.json` accordingly.

```json
{
  "compilerOptions": {
    "target": "ES2019",
    "module": "commonjs",
    "moduleResolution": "node",
    "experimentalDecorators": true,
    "emitDecoratorMetadata": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "outDir": "dist"
  }
}
```

The current core build does not emit TypeScript declaration files. Projects using strict TypeScript settings may need local declarations for the installed package. The package imports TypeScript at runtime to inspect decorated service parameters, so TypeScript must be available in the deployed application.

## Quick start

The example registers a module and calls one of its internal services through the router. Save it as `app.ts`.

```ts
import OrigamiCore, {
  ConfigModel,
  DataInput,
  MessageModel,
  ModuleConfig,
  ModuleInstance,
  OriInjectable,
  OriService,
  Router
} from '@origamicore/core';

@OriInjectable({ domain: 'greetings' })
class GreetingsModule implements ModuleInstance {
  name = 'greetings';

  async start(): Promise<void> {}
  async restart(): Promise<void> {}
  async stop(): Promise<void> {}

  @OriService({ isInternal: true })
  async greet(@DataInput({ service: 'name' }) name: string) {
    return `Hello, ${name}!`;
  }
}

class GreetingsConfig extends ModuleConfig {
  async createInstance(): Promise<ModuleInstance> {
    return new GreetingsModule();
  }
}

async function main() {
  const app = new OrigamiCore(new ConfigModel({
    packageConfig: [new GreetingsConfig()]
  }));

  await app.start();

  const result = await Router.runInternal(
    'greetings',
    'greet',
    new MessageModel({ data: { name: 'Ada' } })
  );

  if (result.error) {
    throw new Error(result.error.message);
  }
  console.log(result.response?.data); // Hello, Ada!
  await app.stop();
}

main().catch(console.error);
```

Compile and run the example from the project directory.

```sh
npx tsc
node dist/app.js
```

Core registers and dispatches services. Add and configure `@origamicore/endpoint` when the application needs an HTTP or WebSocket listener.

## Modules and lifecycle

- Decorate a service class with `@OriInjectable({ domain: '...' })` to register its decorated methods under that domain.
- Implement `ModuleInstance` with a matching `name` and `start`, `restart`, and `stop` methods. The optional `jsonConfig` method receives its `ModuleConfig`.
- Extend `ModuleConfig` and implement `createInstance()`. Add the config to `ConfigModel.packageConfig`.
- `OrigamiCore.start()` creates and configures each instance, starts it, and binds its registered services. Configuration order matters when one module depends on another being started first.
- `app.restart()` and `app.stop()` invoke lifecycle methods on configured instances. Their current implementations invoke instance `restart` and `stop` without awaiting each returned promise.

The source example in [`sample/`](sample/) demonstrates module configuration, model validation, events, and router calls. In the current compiled sample, the `internalService` call returns an error because its `info` argument is not resolved. The quick start above explicitly names its input.

## Services and routing

Mark methods with `@OriService()` to register external services, or use `@OriService({ isInternal: true })` for internal services. `@OriGetService` and `@OriPostService` set the corresponding HTTP method. Service options also include `service`, `route`, `method`, `isPublic`, `roles`, `isEvent`, and `maxUploadSize`.

Use `Router.runInternal(domain, service, message)` for internal services. Use `Router.runExternal(domain, service, message, path, method)` for external services. External paths use `/<domain>/<service>` followed by any segments declared in `route`. For example, `route: ':id'` matches `/users/profile/42` for domain `users` and service `profile`. When matching routes share a method, literal segments take precedence over parameters.

Service arguments are resolved from properties of `MessageModel.data`. To specify the input key explicitly, use `@DataInput({ service: 'name' })`, as in the quick start. `@SessionInput` receives `MessageModel.session`, `@DataInput` also configures conversion and validation, and `@EventInput`, `@EventKeyInput`, and `@OdataInput` supply their respective contexts. Service return values are wrapped in a `RouteResponse` unless the service already returns one. Inspect `result.error` and `result.response?.data` when calling the router.

`isPublic` and `roles` are route metadata. An endpoint integration must enforce the access policy. Calls made directly through `Router` do not automatically go through endpoint authorization, and services remain responsible for record-level and tenant-level access checks.

## Models and validation

Use `@OriModel()` on a class extending `OriModelBase` and `@OriProps()` on properties that need validation or serialization behavior.

```ts
import { OriModel, OriModelBase, OriProps } from '@origamicore/core';

@OriModel()
class Person extends OriModelBase {
  @OriProps({ isRequired: true, minLength: 2 })
  name: string;

  constructor(name: string) {
    super();
    this.name = name;
  }
}

const person = new Person('Ada');
console.log(person.isValid()); // true, or a validation error string
```

`OriModelBase` also provides `toJSON()`, `clearByTag()` and `removeByTag()`. See [`sample/module/models/`](sample/module/models/) for additional model examples.

## CLI

The CLI is a separate package. Its local source exposes the following commands.

```sh
npm install -g @origamicore/cli
occli --new my-project
cd my-project
occli --addmodule users
occli dev
```

`occli bun` starts the Bun development workflow. `occli --ui 4000` starts the local UI. Run `occli --help` for the installed CLI's available commands. The generated project may use package versions different from this checkout.

## Working on core

From this repository:

```sh
npm install
npm run build
npm test
npm run run-sample
```

`npm test` builds the project and runs the router and lifecycle regression suite in [`test/router-refactor.test.js`](test/router-refactor.test.js). The sample starts an event interval, so stop the process after inspecting its output.

The implementation is organized around [`src/decorators/`](src/decorators/), [`src/router/`](src/router/), [`src/models/`](src/models/), and [`src/mqServices/`](src/mqServices/). [`index.ts`](index.ts) lists the package exports.

## License

The package metadata identifies the license as MIT.
