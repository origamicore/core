import ArgModel from "../models/argModel";
import ExternalService, { HttpMethod } from "../models/externalService";
import InternalService from "../models/internalService";
import Router from "../router/router";
import Container, { FunctionModel, FunctionOption, ModelContainer, ModelProps, ParamModel, Type } from "./container";
import ModelRegistry from "./modelRegistry"; 
import 'reflect-metadata'
import * as fs from "fs";
import * as path from "path";
import ts from "typescript";

function getDecoratorSourcePaths():string[]
{
    let stack=(new Error().stack??'').split('\n');
    const files:string[]=[];
    for(let line of stack)
    {
        let fileMatch=line.match(/\((.*):\d+:\d+\)/)??line.match(/at (.*):\d+:\d+/);
        if(!fileMatch)continue;
        let filePath=fileMatch[1];
        if(!filePath || filePath.indexOf(__filename)>-1)continue;
        if(fs.existsSync(filePath))
        {
            if (!files.includes(filePath)) files.push(filePath);
        }
    }
    return files;
}

function getPropertyName(name:any)
{
    if(!name)return null;
    if(ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name))
    {
        return name.text;
    }
    return null;
}

function resolveMethodParamNames(className:string,methodName:string)
{
    for (const filePath of getDecoratorSourcePaths()) {
    let sourceText=fs.readFileSync(filePath,'utf8');
    let scriptKind=path.extname(filePath).toLowerCase()=='.js'?ts.ScriptKind.JS:ts.ScriptKind.TS;
    let sourceFile=ts.createSourceFile(path.basename(filePath),sourceText,ts.ScriptTarget.Latest,true,scriptKind);
    let params:string[]=[];

    let visit=(node:ts.Node)=>{
        if(params.length)return;
        if((ts.isClassDeclaration(node) || ts.isClassExpression(node)) && node.name?.text==className)
        {
            for(let member of node.members)
            {
                if(!ts.isMethodDeclaration(member))continue;
                if(getPropertyName(member.name)!=methodName)continue;
                params=member.parameters.map((param,index)=>{
                    if(ts.isIdentifier(param.name))
                    {
                        return param.name.text;
                    }
                    return `arg${index}`;
                });
                return;
            }
        }
        ts.forEachChild(node,visit);
    }
    visit(sourceFile);
    if (params.length) return params;
    }
    return [];
}



var container:Container=new Container();
export  function OdataInput (target: Object, propertyKey: string , parameterIndex: number) { 
    container.addParamData(propertyKey,new ParamModel({
        index:parameterIndex,
        type:'odata'
    })) 
}
export  function EventInput (target: Object, propertyKey: string , parameterIndex: number) { 
    container.addParamData(propertyKey,new ParamModel({
        index:parameterIndex,
        type:'event'
    })) 
}
export  function EventKeyInput (target: Object, propertyKey: string , parameterIndex: number) { 
    container.addParamData(propertyKey,new ParamModel({
        index:parameterIndex,
        type:'eventKey'
    })) 
}
export  function SessionInput (target: Object, propertyKey: string , parameterIndex: number) { 
    container.addParamData(propertyKey,new ParamModel({
        index:parameterIndex,
        type:'session'
    })) 
}

export function DataInput(fields?: { 
    service?: string,  
    isRequired?:boolean
    isArray?:boolean
    classType?:any
    basicType?:any
  })
{
    return function (target: Object, propertyKey: string, parameterIndex: number) { 
        var func:any=target[propertyKey] as Function;
        type types = Parameters<typeof func>;
        var a={} 
        container.addParamData(propertyKey,new ParamModel({
            index:parameterIndex,
            name:fields?.service,
            type:'input',
            isRequired:fields?.isRequired,
            classType:fields?.classType,
            basicType:fields?.basicType,
            isArray:fields?.isArray,
        }))
    }

}
function addService(target: any, propertyKey: string, descriptor: PropertyDescriptor,fields:any)
{
    container.setParamNames(propertyKey,resolveMethodParamNames(target.constructor.name,propertyKey));
    const paramTypes = Reflect.getMetadata('design:paramtypes', target, propertyKey)
    if(paramTypes)
    {
        let paramNames=container.getFunction(propertyKey)?.paramNames??[];
        var s = paramTypes.map(a => a) ;    
        for(let index=0;index< s.length;index++)
        { 
            let paramTypeName=s[index].name;  
            let basicType:any;
            let manualType:any; 
            if(paramTypeName=='Array'||paramTypeName=='Object')
            {
                //TODO
            }
            else if(paramTypeName=='Number' || paramTypeName=='Boolean'|| paramTypeName=='String'|| paramTypeName=='Date')
            {
                basicType=s[index];  
            } 
            else  
            {
                manualType=s[index]
            }
            
            container.addParamData(propertyKey,new ParamModel({
                index:index,
                name:paramNames[index],
                type:'input',
                //isRequired:fields?.isRequired,
                classType:manualType,
                basicType
            })) 
        }

    }
    else
    {
        console.log('Service Type Warning');
    }
    container.setFunction(propertyKey,new FunctionOption(fields as any));
    container.getFunction(propertyKey)?.setOwnerType(target.constructor);

}
export function OriService(fields?: {
   // domain?: string,
    route?:string;
    service?: string, 
    isInternal?:boolean,
    isPublic?:boolean,
    roles?: number[] 
    maxUploadSize?:number
    method?:HttpMethod,
    isEvent?:boolean
  }) { 
    return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {  
         addService(target,propertyKey,descriptor,fields)
    };
}
export function OriGetService(fields?: {
   // domain?: string,
    route?:string;
    service?: string, 
    isInternal?:boolean,
    isPublic?:boolean,
    roles?: number[] 
    maxUploadSize?:number
    method?:HttpMethod,
    isEvent?:boolean
  }) { 
    return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {  
        if(!fields)fields={};
        fields['method']=HttpMethod.Get;
         addService(target,propertyKey,descriptor,fields)
    };
}
export function OriPostService(fields?: {
   // domain?: string,
    route?:string;
    service?: string, 
    isInternal?:boolean,
    isPublic?:boolean,
    roles?: number[] 
    maxUploadSize?:number
    method?:HttpMethod,
    isEvent?:boolean
  }) { 
    return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {   
        if(!fields)fields={};
        fields['method']=HttpMethod.Post;
         addService(target,propertyKey,descriptor,fields)
    };
}
  
export default function OriInjectable(fields: {
    domain: string, 
  }) {
    return function <T>(target: Type<T>) {
        for(let func of container.getFunctions())
        {
            if(!target.prototype[func.name])continue;
            var paramList:ArgModel[]=[];
            let indexes=Array.from(func.params.keys());
            let maxIndex=Math.max(func.paramNames.length-1,indexes.length?Math.max(...indexes):-1);
            for(let index=0;index<=maxIndex;index++)
            {
                let pmodel=func.params.get(index);
                let paramName=pmodel?.name??func.paramNames[index]??`arg${index}`;
                paramList.push(new ArgModel({name:paramName}))
            } 
            func.params.forEach((pmodel:ParamModel,fparam:number)=>{
 
                if(pmodel.type=='session')paramList[pmodel.index].isSession=true;
                if(pmodel.type=='odata')paramList[pmodel.index].isOdata=true;
                if(pmodel.type=='event')paramList[pmodel.index].isEvent=true;
                if(pmodel.type=='eventKey')paramList[pmodel.index].isEventKey=true;
                if(pmodel.classType)paramList[pmodel.index].type= pmodel.classType ; 
                if(pmodel.basicType)paramList[pmodel.index].basicType= pmodel.basicType ; 
                if(pmodel.isArray)paramList[pmodel.index].isArray= pmodel.isArray ; 
                if(pmodel.isRequired)paramList[pmodel.index].isRequired= pmodel.isRequired ; 
            }) 
            if(func.option.isInternal)
            {
                var service=func.name;
                if(func.option.service)service=func.option.service;
                Router.addInternalRoute(fields.domain,service,new InternalService({
                    isEvent:func.option.isEvent,
                    functionName:func.name,
                    args:paramList,
                    providerType:func.ownerType
                }) )
            }
            else
            {
                var service=func.name;
                if(func.option.service)service=func.option.service;
                Router.addExternalRoute(fields.domain,service,new ExternalService({
                    functionName:func.name,
                    isPublic:func.option.isPublic,
                    isEvent:func.option.isEvent,
                    maxUploadSize:func.option.maxUploadSize,
                    roles:func.option.roles, 
                    args:paramList,
                    method:func.option.method,
                    route:func.option.route,
                    providerType:func.ownerType
                }))

            }
        } 
        container=new Container();
    };
  }


export function OriModel(fields?: {
     data?:any
  }) {
    return function <T>(target: Type<T>) {
        ModelContainer.addModel(target.name,fields?.data);
    };
  }
 

export function OriProps(fields?: { 
    readOnly?: (p:any)=>any
    title?:string
    tags?:string[]|string
    minLength?: number  
    minLengthError?:string
    maxLength?: number  
    maxLengthError?:string
    ignoreToJson?:boolean
    isRequired?:boolean
    isRequiredError?:string
    type?:string
    data?:any
  })
{
    return function(target: Object, propertyKey: string) { 
        var t = Reflect.getMetadata("design:type", target, propertyKey);
        // console.log('-----------------------', target, propertyKey);
        // console.log('-----------------------', t?.name  );
        if(!t)console.log('type warning');
        
        if(!fields)fields={};
        fields.type=t?.name; 
        let className=target.constructor.name;
        ModelContainer.addProp(new ModelProps(propertyKey,fields));
         
        if(fields?.readOnly)
        {
            Object.defineProperty(target, propertyKey, {
                get: function() {
                    return  fields?.readOnly(this);
                } 
            }); 
            return
        }
        const getter = function() {
            return  this['@'+propertyKey];
        };
        const setter = function(newVal: any) {  
            var errors = ModelRegistry.validate(this.constructor.name,propertyKey,newVal); 
            if(errors?.length)
            {
                let x= ModelRegistry.getModel(className)
                throw errors

            }
            this['@'+propertyKey] = newVal;   

        }; 
        Object.defineProperty(target, propertyKey, {
            get: getter,
            set: setter
        }); 
    }

}

