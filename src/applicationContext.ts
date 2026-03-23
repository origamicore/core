import ConfigModel from "./models/configModel";
import RouteRuntime from "./router/routeRuntime";

export default class ApplicationContext
{
    config:ConfigModel;
    routes: Map<string,RouteRuntime> = new Map<string,RouteRuntime>();

    activate()
    {
        setAppContext(this);
        return this;
    }

    static getCurrent()
    {
        return getAppContext();
    }
}

let currentContext:ApplicationContext=new ApplicationContext();

export function getAppContext()
{
    return currentContext;
}

export function setAppContext(context:ApplicationContext)
{
    currentContext=context;
    return currentContext;
}

