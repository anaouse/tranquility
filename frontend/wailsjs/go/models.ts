export namespace main {
	
	export class Config {
	    dirPath: string;
	    activePage: string;
	    activeNovel: string;
	    sidebarOpen: boolean;
	    novelLayouts: Record<string, Array<string>>;
	
	    static createFrom(source: any = {}) {
	        return new Config(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.dirPath = source["dirPath"];
	        this.activePage = source["activePage"];
	        this.activeNovel = source["activeNovel"];
	        this.sidebarOpen = source["sidebarOpen"];
	        this.novelLayouts = source["novelLayouts"];
	    }
	}

}

