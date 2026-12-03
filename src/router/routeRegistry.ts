import { getAppContext } from "../applicationContext";
import ExternalService, { HttpMethod } from "../models/externalService";
import InternalService from "../models/internalService";
import RouteRuntime from "./routeRuntime";

export default class RouteRegistry
{
    getRoutes()
    {
        return getAppContext().routes;
    }

    getDomains()
    {
        return Array.from(this.getRoutes().keys()).map(p=>p+'');
    }

    getExternalServices(domain:string)
    {
        let route=this.getRoutes().get(domain);
        if(!route)return [];
        return Array.from(route.externalServices.keys()).map(p=>p+'');
    }

    getRouteData(domain:string,service:string):ExternalService|ExternalService[]
    {
        let route=this.getRoutes().get(domain);
        if(!route)return null;
        return route.externalServices.get(service);
    }

    getRouteRuntime(domain:string)
    {
        return this.getRoutes().get(domain);
    }

    addExternalRoute(domain:string,service:string,data:ExternalService)
    {
        if(!this.getRoutes().get(domain))this.getRoutes().set(domain,new RouteRuntime());
        let srv=this.getRoutes().get(domain).externalServices.get(service);
        if(!srv)
        {
            this.getRoutes().get(domain).externalServices.set(service,data);
            return;
        }

        let services=Array.isArray(srv) ? srv : [srv];
        if(services.some(current => this.routesOverlap(current,data) && this.methodsOverlap(current.method,data.method) && this.routeSpecificity(current)==this.routeSpecificity(data)))
            throw 'Duplicated Service : '+ domain+'/'+service;

        services.push(data);
        this.getRoutes().get(domain).externalServices.set(service,services);
    }

    private methodsOverlap(left:HttpMethod,right:HttpMethod)
    {
        let leftMethod=left??getAppContext().config?.defaultMethod??HttpMethod.None;
        let rightMethod=right??getAppContext().config?.defaultMethod??HttpMethod.None;
        return leftMethod==HttpMethod.None || rightMethod==HttpMethod.None || leftMethod==rightMethod;
    }

    private routesOverlap(left:ExternalService,right:ExternalService)
    {
        if(left.routeMap.length!=right.routeMap.length)return false;
        return left.routeMap.every((segment,index)=>
            segment.isParam || right.routeMap[index].isParam || segment.name==right.routeMap[index].name
        );
    }

    private routeSpecificity(service:ExternalService)
    {
        return service.routeMap.filter(segment=>!segment.isParam).length;
    }

    addInternalRoute(domain:string,service:string,data:InternalService)
    {
        if(!this.getRoutes().get(domain))this.getRoutes().set(domain,new RouteRuntime());
        this.getRoutes().get(domain).services.set(service,data);
    }
}

export const routeRegistry=new RouteRegistry();

