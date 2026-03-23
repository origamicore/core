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
        if(srv)
        {
            if(Array.isArray(srv))
            {
                if(srv.filter(p=>p.method==HttpMethod.None || p.method==data.method)[0] || data.method==HttpMethod.None)
                    throw 'Duplicated Service : '+ domain+'/'+service;
                srv.push(data);
            }
            else
            {
                if(srv.method==HttpMethod.None || srv.method==data.method || data.method==HttpMethod.None)
                    throw 'Duplicated Service : '+ domain+'/'+service;
                this.getRoutes().get(domain).externalServices.set(service,[srv,data]);
            }
            return;
        }
        this.getRoutes().get(domain).externalServices.set(service,data);
    }

    addInternalRoute(domain:string,service:string,data:InternalService)
    {
        if(!this.getRoutes().get(domain))this.getRoutes().set(domain,new RouteRuntime());
        this.getRoutes().get(domain).services.set(service,data);
    }
}

export const routeRegistry=new RouteRegistry();

