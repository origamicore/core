import ConfigModel from "./models/configModel";
import RouteService from "./router/routeService";

export default class ApplicationContext
{
    config:ConfigModel;
    routes: Map<string,RouteService> = new Map<string,RouteService>();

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
