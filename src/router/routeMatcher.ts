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
        if(domain==null || !routeRegistry.getRouteRuntime(domain))
        {
            return RouteErrorMessage.domainNotExist;
        }

        let internalService=routeRegistry.getRouteRuntime(domain)?.services.get(service);
        if(!internalService)
        {
            return RouteErrorMessage.serviceNotExist;
        }

        return internalService;
    }

    getExternalService(domain:string,service:string,route:string,httpMethod:string):ExternalService|ResponseErrorModel
    {
        if(domain==null || !routeRegistry.getRouteRuntime(domain))
        {
            return RouteErrorMessage.domainNotExist;
        }

        let routeRuntime=routeRegistry.getRouteRuntime(domain);
        let existService=routeRuntime?.externalServices.get(service);
        if(!existService)
        {
            return RouteErrorMessage.serviceNotExist;
        }

        let services=Array.isArray(existService) ? existService : [existService];
        let candidates=services.filter(srv=>{
            let method=srv.method??getAppContext().config?.defaultMethod;
            return (!method || method==HttpMethod.None || method==httpMethod) && srv.validateRoute(route)!==false;
        });
        if(!candidates.length)return RouteErrorMessage.serviceNotExist;

        // Prefer literal segments over parameters, e.g. "search" over ":id".
        candidates.sort((left,right)=>this.routeSpecificity(right)-this.routeSpecificity(left));
        return candidates[0];
    }

    private routeSpecificity(service:ExternalService)
    {
        return service.routeMap.filter(segment=>!segment.isParam).length;
    }
}

export const routeMatcher=new RouteMatcher();

