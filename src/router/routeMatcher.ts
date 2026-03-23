import { getAppContext } from "../applicationContext";
import ExternalService, { HttpMethod } from "../models/externalService";
import InternalService from "../models/internalService";
import { ResponseErrorModel } from "../models/routeResponse";
import RouteErrorMessage from "./routeErrorMessage";
import { routeRegistry } from "./routeRegistry";

export default class RouteMatcher
{
    getInternalService(domain:string,service:string):InternalService|ResponseErrorModel
    {
        if(domain==null || !routeRegistry.getRouteService(domain))
        {
            return RouteErrorMessage.domainNotExist;
        }

        let internalService=routeRegistry.getRouteService(domain)?.services.get(service);
        if(!internalService)
        {
            return RouteErrorMessage.serviceNotExist;
        }

        return internalService;
    }

    getExternalService(domain:string,service:string,route:string,httpMethod:string):ExternalService|ResponseErrorModel
    {
        if(domain==null || !routeRegistry.getRouteService(domain))
        {
            return RouteErrorMessage.domainNotExist;
        }

        let routeService=routeRegistry.getRouteService(domain);
        let existService=routeService?.externalServices.get(service);
        if(!existService)
        {
            return RouteErrorMessage.serviceNotExist;
        }

        let srv:ExternalService;
        if(Array.isArray(existService))
        {
            srv=existService.filter(p=>p.method==httpMethod)[0];
            if(!srv)
            {
                return RouteErrorMessage.serviceNotExist;
            }
        }
        else
        {
            srv=existService;
        }

        let routeData=srv.validateRoute(route);
        if(!routeData)return RouteErrorMessage.serviceNotExist;

        let method=srv.method??getAppContext().config?.defaultMethod;
        if(method && method!=HttpMethod.None && method!=httpMethod)
        {
            return RouteErrorMessage.serviceNotExist;
        }

        return srv;
    }
}

export const routeMatcher=new RouteMatcher();
