import ApplicationContext from "./applicationContext";
import { CloudType } from "./models/cloudConfig";
import ConfigModel from "./models/configModel";
import ModuleConfig from "./models/moduleConfig";
import ModuleInstance from "./models/moduleInstance";
import Router from "./router/router";
export default class OrigamiCore
{
	config:ConfigModel;
	context:ApplicationContext;
	instances:ModuleInstance[]=[]
	constructor(config:ConfigModel,context:ApplicationContext=ApplicationContext.getCurrent())
	{
		this.context=context.activate();
		this.config=config;
		this.context.config=config;
	}
	private async createConfiguredInstance(config:ModuleConfig)
	{
		let instance=await config.createInstance();
		await config.configureInstance(instance);
		return instance;
	}
	async start(indexes:number[]=[],mqAddress:string='')
	{ 
		if(mqAddress)
		{
			for(let i=0;i<this.config.packageConfig.length;i++)
			{
				let config=this.config.packageConfig[i];
				if(config.cloud)
				{
					if(indexes.indexOf(i)>-1)
					{
						var instance=await this.createConfiguredInstance(config);
						await instance.start();
						Router.setMQReceiver(mqAddress,instance,config.cloud.maxProcess);
						Router.setInstance(instance);
						this.instances.push(instance); 
					}
					else
					{
						
						if(config.cloud.type==CloudType.None)
						{
							continue
						}
						var instance=await this.createConfiguredInstance(config);
						Router.setMQSender(mqAddress,instance);					
					}
				}
				else
				{
					var instance=await this.createConfiguredInstance(config);
					await instance.start();
					Router.setInstance(instance);
					this.instances.push(instance);
				}
			}
		}
		else
		{
			for(var config of this.config.packageConfig)
			{
				var instance=await this.createConfiguredInstance(config);
				await instance.start();
				Router.setInstance(instance);
				this.instances.push(instance);
			}  
		}
	}
	async stop(index:number=-1)
	{ 
		if(index>-1)
		{
			this.instances[index].stop();
		}
		else
		{
			for(var instance of this.instances)
			{ 
				instance.stop();
			}
		}
	}
	async restart(index:number=-1)
	{ 
		if(index>-1)
		{
			this.instances[index].restart();
		}
		else
		{
			for(var instance of this.instances)
			{ 
				instance.restart();
			}
		}
	}
}

