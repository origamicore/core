import CloudConfig from "./cloudConfig";
import ModuleInstance from "./moduleInstance";

export default abstract class ModuleConfig
{
    id:string='' 
    inMainThread:boolean;
    cloud:CloudConfig;
    public constructor(
        fields?: {
          id?: string,  
          inMainThread?:boolean
          cloud?:CloudConfig
        }) {
        if (fields) Object.assign(this, fields);
        if(!this.id)this.id=Math.random().toString();
    }
    async configureInstance(instance:ModuleInstance)
    {
        if(instance?.jsonConfig)
        {
            await instance.jsonConfig(this);
        }
        return instance;
    }
    abstract createInstance():Promise<ModuleInstance> ;
}

