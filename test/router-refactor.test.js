require('reflect-metadata');
const assert = require('node:assert/strict');

const ApplicationContextModule = require('../dist/src/applicationContext');
const ApplicationContext = ApplicationContextModule.default;
const { setAppContext } = ApplicationContextModule;
const Core = require('../dist');
const Router = require('../dist/src/router/router').default;
const InternalService = require('../dist/src/models/internalService').default;
const ExternalServiceModule = require('../dist/src/models/extrnalService');
const ExtrnalService = ExternalServiceModule.default;
const { HttpMethod } = ExternalServiceModule;
const MessageModel = require('../dist/src/models/messageModel').default;
const ArgModel = require('../dist/src/models/argModel').default;
const ConfigModel = require('../dist/src/models/configModel').default;
const OriInjectable = Core.OriInjectable;
const OriService = Core.OriService;
const OrigamiCore = Core.default;
const ModuleConfig = Core.ModuleConfig;

function createContext(defaultMethod = HttpMethod.None) {
  const context = new ApplicationContext();
  context.config = new ConfigModel({ defaultMethod });
  setAppContext(context);
  return context;
}

async function testRouterFacade() {
  createContext();

  Router.addInternalRoute(
    'alpha',
    'hello',
    new InternalService({
      functionName: 'hello',
      args: [new ArgModel({ name: 'name' })],
    })
  );

  const instance = {
    name: 'alpha',
    async hello(name) {
      return `hello ${name}`;
    },
  };

  Router.setInstance(instance);

  assert.deepEqual(Router.getDomains(), ['alpha']);

  const response = await Router.runInternal(
    'alpha',
    'hello',
    new MessageModel({ data: { name: 'origami' } })
  );

  assert.equal(response.response.data, 'hello origami');
}

async function testExternalDispatch() {
  createContext();

  Router.addExternalRoute(
    'users',
    'byId',
    new ExtrnalService({
      functionName: 'byId',
      method: HttpMethod.Get,
      route: 'profile/:id',
      args: [new ArgModel({ name: 'id', basicType: String, isRequired: true })],
    })
  );

  const instance = {
    name: 'users',
    async byId(id) {
      return { id };
    },
  };

  Router.setInstance(instance);

  const routeData = Router.getRouteData('users', 'byId');
  assert.ok(routeData instanceof ExtrnalService);

  const response = await Router.runExternal(
    'users',
    'byId',
    new MessageModel({ data: {} }),
    '/users/byId/profile/42',
    'GET'
  );

  assert.equal(response.response.data.id, '42');
}

async function testApplicationContextIsolation() {
  createContext();
  Router.addInternalRoute(
    'first',
    'ping',
    new InternalService({
      functionName: 'ping',
      args: [],
    })
  );

  const firstInstance = {
    name: 'first',
    async ping() {
      return 'pong';
    },
  };

  Router.setInstance(firstInstance);

  const firstResponse = await Router.runInternal('first', 'ping', new MessageModel());
  assert.equal(firstResponse.response.data, 'pong');

  createContext();
  assert.deepEqual(Router.getDomains(), []);

  const missingResponse = await Router.runInternal('first', 'ping', new MessageModel());
  assert.equal(missingResponse.error.message, 'Domain Not Exist');
}

async function testDuplicateExternalServiceProtection() {
  createContext();

  Router.addExternalRoute(
    'dup',
    'profile',
    new ExtrnalService({
      functionName: 'profile',
      method: HttpMethod.Get,
    })
  );

  assert.throws(() => {
    Router.addExternalRoute(
      'dup',
      'profile',
      new ExtrnalService({
        functionName: 'profileAgain',
        method: HttpMethod.Get,
      })
    );
  }, /Duplicated Service/);
}

async function testExternalRoutesCanShareServiceAndMethod() {
  createContext();

  Router.addExternalRoute(
    'users',
    'profile',
    new ExtrnalService({
      functionName: 'byId',
      method: HttpMethod.Get,
      route: ':id',
    })
  );
  Router.addExternalRoute(
    'users',
    'profile',
    new ExtrnalService({
      functionName: 'search',
      method: HttpMethod.Get,
      route: 'search',
    })
  );

  const byId = Router.getRouteData('users', 'profile');
  assert.ok(Array.isArray(byId));

  const matcher = require('../dist/src/router/routeMatcher').routeMatcher;
  assert.equal(
    matcher.getExternalService('users', 'profile', '/users/profile/search', 'GET').functionName,
    'search'
  );
  assert.equal(
    matcher.getExternalService('users', 'profile', '/users/profile/42', 'GET').functionName,
    'byId'
  );

  assert.throws(() => {
    Router.addExternalRoute(
      'users',
      'profile',
      new ExtrnalService({
        functionName: 'byName',
        method: HttpMethod.Get,
        route: ':name',
      })
    );
  }, /Duplicated Service/);
}

async function testDecoratorMetadataSupportsDefaultParameters() {
  createContext();

  class DecoratedService {
    constructor() {
      this.name = 'decorators';
    }

    async greet(name = 'guest') {
      return `hello ${name}`;
    }
  }

  Reflect.defineMetadata('design:paramtypes', [String], DecoratedService.prototype, 'greet');
  OriService({ isInternal: true })(
    DecoratedService.prototype,
    'greet',
    Object.getOwnPropertyDescriptor(DecoratedService.prototype, 'greet')
  );
  OriInjectable({ domain: 'decorators' })(DecoratedService);

  Router.setInstance(new DecoratedService());

  const response = await Router.runInternal('decorators', 'greet', new MessageModel({ data: {} }));
  assert.equal(response.response.data, 'hello guest');
}

async function testCompiledDecoratedParameters() {
  createContext();
  const {ParameterFixture} = require('../dist/test/fixtures/decorated-service');
  Router.setInstance(new ParameterFixture());
  const message = () => new MessageModel({data:{username:'alice',password:'secret'}});
  const login = await Router.runExternal('parameter-fixture','login',message(),'/parameter-fixture/login','POST');
  assert.deepEqual(login.response.data,{username:'alice',password:'secret'});
  const mixed = await Router.runExternal('parameter-fixture','mixed',message(),'/parameter-fixture/mixed','POST');
  assert.deepEqual(mixed.response.data,{username:'alice',secret:'secret'});
}

async function testInjectableRouteUsesItsOwnInstanceMethods() {
  createContext();

  class MigrationService {
    async commit() {
      return this.prepare();
    }

    async prepare() {
      return 'prepared';
    }
  }

  Reflect.defineMetadata('design:paramtypes', [], MigrationService.prototype, 'commit');
  OriService({ isInternal: true })(
    MigrationService.prototype,
    'commit',
    Object.getOwnPropertyDescriptor(MigrationService.prototype, 'commit')
  );
  OriInjectable({ domain: 'migration-instance' })(MigrationService);

  Router.setInstance({ name: 'migration-instance' });
  const response = await Router.runInternal('migration-instance', 'commit', new MessageModel());

  assert.equal(response.response.data, 'prepared');
}

async function testInjectableServicesCanBeInjectedIntoOtherServices() {
  createContext();

  class AuthService {
    constructor() {
      this.calls = 0;
    }

    async identify() {
      this.calls++;
      return this.calls;
    }
  }

  class ProfileService {
    constructor(authService) {
      this.authService = authService;
    }

    async getProfile() {
      return { call: await this.authService.identify() };
    }
  }

  OriInjectable({ domain: 'service-dependencies' })(AuthService);
  Reflect.defineMetadata('design:paramtypes', [AuthService], ProfileService);
  Reflect.defineMetadata('design:paramtypes', [], ProfileService.prototype, 'getProfile');
  OriService({ isInternal: true })(
    ProfileService.prototype,
    'getProfile',
    Object.getOwnPropertyDescriptor(ProfileService.prototype, 'getProfile')
  );
  OriInjectable({ domain: 'service-dependencies' })(ProfileService);

  Router.setInstance({ name: 'service-dependencies' });
  const first = await Router.runInternal('service-dependencies', 'getProfile', new MessageModel());
  const second = await Router.runInternal('service-dependencies', 'getProfile', new MessageModel());

  assert.deepEqual(first.response.data, { call: 1 });
  assert.deepEqual(second.response.data, { call: 2 });
}

async function testOrigamiCoreAppliesModuleConfigLifecycle() {
  createContext();

  class LifecycleIndex {
    constructor() {
      this.name = 'lifecycle';
      this.configCalls = 0;
      this.startCalls = 0;
      this.receivedConfig = null;
    }

    async jsonConfig(config) {
      this.configCalls++;
      this.receivedConfig = config;
    }

    async start() {
      this.startCalls++;
    }

    async restart() {}

    async stop() {}
  }

  class LifecycleConfig extends ModuleConfig {
    constructor() {
      super({ id: 'lifecycle-config' });
      this.instance = new LifecycleIndex();
    }

    async createInstance() {
      return this.instance;
    }
  }

  const lifecycleConfig = new LifecycleConfig();
  const app = new OrigamiCore(new ConfigModel({ packageConfig: [lifecycleConfig] }));

  await app.start();

  assert.equal(lifecycleConfig.instance.configCalls, 1);
  assert.equal(lifecycleConfig.instance.startCalls, 1);
  assert.equal(lifecycleConfig.instance.receivedConfig, lifecycleConfig);
}

async function run() {
  const tests = [
    ['Router facade keeps route registry and binding behavior intact', testRouterFacade],
    ['External dispatch resolves route params through the extracted matcher and resolver', testExternalDispatch],
    ['ApplicationContext isolates route state between runs', testApplicationContextIsolation],
    ['Route registry still blocks duplicated external services with the same method', testDuplicateExternalServiceProtection],
    ['External routes may share a service and method when their paths do not overlap', testExternalRoutesCanShareServiceAndMethod],
    ['Decorator metadata supports default parameters without toString parsing', testDecoratorMetadataSupportsDefaultParameters],
    ['Compiled decorated services resolve implicit and explicit input names', testCompiledDecoratedParameters],
    ['Injectable routes call ordinary methods on their own service instance', testInjectableRouteUsesItsOwnInstanceMethods],
    ['Injectable services resolve shared constructor dependencies', testInjectableServicesCanBeInjectedIntoOtherServices],
    ['OrigamiCore applies module config lifecycle before startup', testOrigamiCoreAppliesModuleConfigLifecycle],
  ];

  for (const [name, fn] of tests) {
    await fn();
    console.log(`PASS ${name}`);
  }
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
