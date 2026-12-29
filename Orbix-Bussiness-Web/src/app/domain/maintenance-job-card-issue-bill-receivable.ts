export interface IMaintenanceJobCardIssueBillReceivable {

    id : any
    no : string
    price : number
    cost : number // in currencyCode, as entered on the job card; price is in TZS
    currencyCode : string
    discount : number
    qty : number
    payStatus : string

    maintenanceJobCardId : any

    description : string

    /////////////

    sn : number


    // String id;
	// String no;
	// String name;	
	// String status;
	// String noOfDays;
	// String price;
    // String createdBy;
    // String createdDateTime;
    // String openedBy;
    // String openedDateTime;
    // String closedBy;
    // String closedDateTime;
    // String serviceSpecialist;
    
    // String maintenanceJobCardId;
    
    // String maintenanceIssueTypeId;
    // String maintenanceIssueTypeName;
    
    // String description;
    // String comments;
}