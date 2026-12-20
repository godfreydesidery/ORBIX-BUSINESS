import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Byte } from 'src/custom-packages/util';
import { Injectable } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
//import { NgxSpinnerService } from 'ngx-spinner';
import { finalize, lastValueFrom } from 'rxjs';
import { environment } from 'src/environments/environment';
//import { ICompanyProfile } from '../domain/company';
import { AuthService } from 'src/app/auth.service';
import { logoDataUrl } from 'src/app/common/utils/logo';

const API_URL = environment.apiUrl;

@Injectable({
  providedIn: 'root'
})
export class DataService {

  companyId       : any;
  companyName     : string;
  contactName     : string;
  tin             : string;
  vrn             : string;
  physicalAddress : string;
  postCode        : string;
  postAddress     : string;
  telephone       : string;
  mobile          : string;
  email           : string;
  website         : string
  fax             : string;
  bankAccountName : string;
  bankPhysicalAddress: string;
  bankPostCode    : string;
  bankPostAddress : string;
  bankName        : string;
  bankAccountNo   : string;
  bankAccountName2 : string;
  bankPhysicalAddress2: string;
  bankPostCode2    : string;
  bankPostAddress2 : string;
  bankName2        : string;
  bankAccountNo2   : string;
  bankAccountName3 : string;
  bankPhysicalAddress3: string;
  bankPostCode3   : string;
  bankPostAddress3 : string;
  bankName3        : string;
  bankAccountNo3   : string;

  quotationNotes   : string
  salesInvoiceNotes : string
  

  constructor(private http : HttpClient, 
              private auth : AuthService, 
              private sanitizer: DomSanitizer
              ) {

    this.companyId        = ''
    this.companyName      = ''
    this.contactName      = ''
    this.tin              = ''
    this.vrn              = ''
    this.physicalAddress  = ''
    this.postCode         = ''
    this.postAddress      = ''
    this.telephone        = ''
    this.mobile           = ''
    this.email            = ''
    this.website          = ''
    this.fax              = ''
    this.bankAccountName  = ''
    this.bankPhysicalAddress = ''
    this.bankPostCode     = ''
    this.bankPostAddress  = ''
    this.bankName         = ''
    this.bankAccountNo    = ''
    this.bankAccountName2  = ''
    this.bankPhysicalAddress2 = ''
    this.bankPostCode2     = ''
    this.bankPostAddress2  = ''
    this.bankName2         = ''
    this.bankAccountNo2    = ''
    this.bankAccountName3  = ''
    this.bankPhysicalAddress3 = ''
    this.bankPostCode3     = ''
    this.bankPostAddress3  = ''
    this.bankName3         = ''
    this.bankAccountNo3    = ''

    this.quotationNotes    = ''
    this.salesInvoiceNotes = ''
    
  }

  // The logo and company profile do not change within a login, so they are loaded once per login
  // (keyed by the access token) instead of on every printed document
  cachedLogo : string = ''
  cachedLogoToken : string = ''
  cachedCompanyProfileToken : string = ''

  async getLogo() : Promise<string> {
    const token = this.auth.user?.access_token
    if (this.cachedLogoToken !== '' && this.cachedLogoToken === token) {
      return this.cachedLogo
    }
    var logo : any = ''
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }
    await this.http.get<ICompany>(API_URL+'/company_profile/get_logo', options)
    .toPromise()
    .then(
      res => {
        // '' when no PNG or JPEG logo is saved: the documents are then printed without one, instead of blank
        logo = logoDataUrl((res as any)?.logo)
        this.cachedLogo = logo
        this.cachedLogoToken = token
      }
    )
    .catch(error => {
      console.log(error)
    }) 
    return logo
  }

  async getAddress(){
    await this.getCompanyProfile()
    var cName = this.companyName
    var cPostalAddress = 'P.O. Box '+this.postCode
    var cPhysicalAddress = this.physicalAddress
    var cTelephone = 'Tel: '+this.telephone
    var cMobile = 'Mob: '+this.mobile
    var cFax = 'Fax: '+this.fax
    var cEmail = 'Email: '+this.email
    var cWebsite = this.website
    var tin = 'TIN: '+this.tin
    var vrn = 'VRN: '+this.vrn
    
    var address = [
      {text : cName, fontSize : 16, bold : true, alignment : 'center'},
      {table : {
        headerRows : 0,
        widths: ['100%'],
        body : [
                [{text : '.', fontSize : 9, fillColor : '#546f9c', height : 30}],
                ['']
                ]
    },
    layout : 'headerLineOnly'},
      {text : cPhysicalAddress + ' ' + cPostalAddress + ' ' + cTelephone + ' ' + cEmail + ' ' + cWebsite, fontSize : 9,  alignment : 'center'},
    ]
    return address
  }

  getHorizontalLine() : any{
    try{
      return {table : {headerRows : 1,widths: ['100%'], body : [[''],['']]},layout : 'headerLineOnly'}
    }catch(error){
      return ''
    }    
  }


  async getCompanyProfile() {
    const token = this.auth.user?.access_token
    if (this.cachedCompanyProfileToken !== '' && this.cachedCompanyProfileToken === token) {
      return
    }
    var company! : ICompany
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }
    //this.spinner.show()
    await this.http.get<ICompany>(API_URL+'/company/get', options)
    //.pipe(finalize(() => this.spinner.hide()))
    .toPromise()
    .then(
      data => {

        this.cachedCompanyProfileToken = token
        this.companyId        = ''
        this.companyName      = 'SIGHMAN SAFARI HAULAGE LTD'
        this.contactName      = 'STANSLAUS MTANDI'
        this.tin              = '121-047-810'
        this.vrn              = '40027099P'
        this.physicalAddress  = 'Dar es Salaam, TZ'
        this.postCode         = ''
        this.postAddress      = 'Dar es Salaam, TZ'
        this.telephone        = '255716516888'
        this.mobile           = '255716516888'
        this.email            = 'sighmansafariltd@gmail.com'
        this.website          = 'www.sighmansafariltd.co.tz'
        this.fax              = ''



        // this.companyId        = data?.id
        // this.companyName      = data!.companyName
        // this.contactName      = data!.contactName
        // this.tin              = data!.tin
        // this.vrn              = data!.vrn
        // this.physicalAddress  = data!.physicalAddress
        // this.postCode         = data!.postCode
        // this.postAddress      = data!.postAddress
        // this.telephone        = data!.telephone
        // this.mobile           = data!.mobile
        // this.email            = data!.email
        // this.website          = data!.website
        // this.fax              = data!.fax

        /**
         * Document notes
         */
        // this.quotationNotes = data!.quotationNotes
        // this.salesInvoiceNotes = data!.salesInvoiceNotes
        


        // this.bankAccountName  = data!.bankAccountName
        // this.bankPhysicalAddress = data!.bankPhysicalAddress
        // this.bankPostCode     = data!.bankPostCode
        // this.bankPostAddress  = data!.bankPostAddress
        // this.bankName         = data!.bankName
        // this.bankAccountNo    = data!.bankAccountNo 
        // this.bankAccountName2  = data!.bankAccountName2
        // this.bankPhysicalAddress2 = data!.bankPhysicalAddress2
        // this.bankPostCode2     = data!.bankPostCode2
        // this.bankPostAddress2  = data!.bankPostAddress2
        // this.bankName2         = data!.bankName2
        // this.bankAccountNo2    = data!.bankAccountNo2  
        // this.bankAccountName3  = data!.bankAccountName3
        // this.bankPhysicalAddress3 = data!.bankPhysicalAddress3
        // this.bankPostCode3     = data!.bankPostCode3
        // this.bankPostAddress3  = data!.bankPostAddress3
        // this.bankName3         = data!.bankName3
        // this.bankAccountNo3    = data!.bankAccountNo3  
        
        // company.bankAccountName = this.bankAccountName
        // company.bankPhysicalAddress = this.bankPhysicalAddress
        // company.bankPostCode = this.bankPostCode
        // company.bankPostAddress = this.bankPostAddress
        // company.bankName = this.bankName
        // company.bankAccountNo = this.bankAccountNo

        // company.bankAccountName2 = this.bankAccountName2
        // company.bankPhysicalAddress2 = this.bankPhysicalAddress2
        // company.bankPostCode2 = this.bankPostCode2
        // company.bankPostAddress2 = this.bankPostAddress2
        // company.bankName2 = this.bankName2
        // company.bankAccountNo2 = this.bankAccountNo2

        // company.bankAccountName3 = this.bankAccountName3
        // company.bankPhysicalAddress3 = this.bankPhysicalAddress3
        // company.bankPostCode3 = this.bankPostCode3
        // company.bankPostAddress3 = this.bankPostAddress3
        // company.bankName3 = this.bankName3
        // company.bankAccountNo3 = this.bankAccountNo3
      }
    )
    .catch(
      (error) => {
        console.log(error)
      }
    )

    this.companyId        = ''
    this.companyName      = 'SIGHMAN SAFARI HAULAGE LTD'
    this.contactName      = 'STANSLAUS MTANDI'
    this.tin              = '121-047-810'
    this.vrn              = '40027099P'
    this.physicalAddress  = 'Dar es Salaam, TZ'
    this.postCode         = ''
    this.postAddress      = 'Dar es Salaam, TZ'
    this.telephone        = '255716516888'
    this.mobile           = '255716516888'
    this.email            = 'sighmansafariltd@gmail.com'
    this.website          = 'www.sighmansafariltd.co.tz'
    this.fax              = ''

    return company
  }

  // async getBranchReceiptHeader(receiptNo : string){
  //   let options = {
  //     headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
  //   }
  //   await this.http.get<IBranchReceiptHeader>(API_URL+'/companies/get_branch_receipt_header_by_user', options)
  //   .toPromise()
  //   .then(
  //     data => {
  //       console.log(data)

  //       var companyName = data!.companyName
  //       var branchName = data!.branchName
  //       var address = data!.address
  //       var location = data!.location
  //       var email = data!.email
  //       var website = data!.website
  //       var tin = data!.tin
  //       var vrn = data!.vrn

  //       var address = {
  //         headerRows : 0,
  //         widths : [200],
  //         body : [
  //           [{text : 'Document #: '+receiptNo, fontSize : 12, bold : true, alignment : 'right'}],            
  //           [{text : ' ', fontSize : 7, bold : true, alignment : 'center'}],
  //           [{text : companyName, fontSize : 12, bold : true, alignment : 'center'}],
  //           [{text : branchName, fontSize : 12, bold : true, alignment : 'center'}],
  //           [{text : address, fontSize : 12, bold : true, alignment : 'center'}],
  //           [{text : location, fontSize : 12, bold : true, alignment : 'center'}],
  //           [{text : email, fontSize : 12, bold : true, alignment : 'center'}],
  //           [{text : website, fontSize : 12, bold : true, alignment : 'center'}],
  //           [{text : tin, fontSize : 12, bold : true, alignment : 'center'}],
  //           [{text : vrn, fontSize : 12, bold : true, alignment : 'center'}]
  //         ]
  //       }
  //       return address
  //     }
  //   )
  //   .catch(error => {
  //     console.log(error)
  //   })


  // }

  // The branch receipt header depends only on the logged in user, so it is loaded once per login
  // (keyed by the access token) instead of on every printed receipt
  cachedBranchReceiptHeader : IBranchReceiptHeader | undefined = undefined
  cachedBranchReceiptHeaderToken : string = ''

  async getBranchReceiptHeaderData(options : { headers : HttpHeaders }) : Promise<IBranchReceiptHeader | undefined> {
    const token = this.auth.user?.access_token
    if (this.cachedBranchReceiptHeader !== undefined && this.cachedBranchReceiptHeaderToken === token) {
      return this.cachedBranchReceiptHeader
    }
    const data = await this.http
      .get<IBranchReceiptHeader>(
        API_URL + '/companies/get_branch_receipt_header_by_user',
        options
      )
      .toPromise();
    if (data) {
      this.cachedBranchReceiptHeader = data
      this.cachedBranchReceiptHeaderToken = token
    }
    return data
  }

  async getBranchReceiptHeader(receiptNo: string) {
    try {
      const options = {
        headers: new HttpHeaders().set('Authorization','Bearer ' + this.auth.user.access_token),
      }
  
      // Fetch data from the API (once per login)
      const data = await this.getBranchReceiptHeaderData(options);
  
      if (data) {
        const {
          companyName,
          branchName,
          address,
          location,
          email,
          website,
          tin,
          vrn,
        } = data;
  
        // Create the address object
        const receiptHeader = {
          headerRows: 0,
          widths: [200],
          body: [
            [
              {
                text: 'Document #: ' + receiptNo,
                fontSize: 12,
                bold: true,
                alignment: 'right',
              },
            ],
            [{ text: ' ', fontSize: 7, bold: true, alignment: 'center' }],
            [{ text: companyName, fontSize: 12, bold: true, alignment: 'center' }],
            [{ text: branchName, fontSize: 10, bold: true, alignment: 'center' }],
            [{ text: address, fontSize: 8, bold: true, alignment: 'center' }],
            [{ text: location, fontSize: 8, bold: true, alignment: 'center' }],
            [{ text: email, fontSize: 8, bold: true, alignment: 'center' }],
            [{ text: website, fontSize: 8, bold: true, alignment: 'center' }],
            // [{ text: tin, fontSize: 8, bold: true, alignment: 'center' }],
            // [{ text: vrn, fontSize: 8, bold: true, alignment: 'center' }],
          ],
        };
  
        return receiptHeader;
      } else {
        console.log('No data received from API.');
        return null;
      }
    } catch (error) {
      console.error('Error fetching receipt header:', error);
      return null;
    }
  }

  async getBranchReceiptHeaderWithNoTinAndVrn(receiptNo: string) {
    try {
      const options = {
        headers: new HttpHeaders().set('Authorization','Bearer ' + this.auth.user.access_token),
      }
  
      // Fetch data from the API (once per login)
      const data = await this.getBranchReceiptHeaderData(options);
  
      if (data) {
        const {
          companyName,
          branchName,
          address,
          location,
          email,
          website,
          tin,
          vrn,
        } = data;
  
        // Create the address object
        const receiptHeader = {
          headerRows: 0,
          widths: [200],
          body: [
            [
              {
                text: 'Document #: ' + receiptNo,
                fontSize: 12,
                bold: true,
                alignment: 'right',
              },
            ],
            [{ text: ' ', fontSize: 7, bold: true, alignment: 'center' }],
            [{ text: companyName, fontSize: 12, bold: true, alignment: 'center' }],
            [{ text: branchName, fontSize: 10, bold: true, alignment: 'center' }],
            [{ text: address, fontSize: 8, bold: true, alignment: 'center' }],
            [{ text: location, fontSize: 8, bold: true, alignment: 'center' }],
            [{ text: email, fontSize: 8, bold: true, alignment: 'center' }],
            [{ text: website, fontSize: 8, bold: true, alignment: 'center' }],
            // [{ text: tin, fontSize: 8, bold: true, alignment: 'center' }],
            // [{ text: vrn, fontSize: 8, bold: true, alignment: 'center' }],
          ],
        };
  
        return receiptHeader;
      } else {
        console.log('No data received from API.');
        return null;
      }
    } catch (error) {
      console.error('Error fetching receipt header:', error);
      return null;
    }
  }










  async getDocumentHeader11() {
    try {
      const options = {
        headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token),
      };
  
      // Fetch logo
      const logoBase64 = await this.getLogo();
      const logo = logoBase64
        ? { image: logoBase64, width: 70, absolutePosition: { x: 40, y: 40 } }
        : { text: '', width: 70, height: 70, absolutePosition: { x: 40, y: 40 } };
  
      // Fetch branch report header data
      const data = await lastValueFrom(
        this.http.get<IBranchReportHeader>(
          `${API_URL}/companies/get_branch_receipt_header_by_user`,
          options
        )
      );
  
      if (data) {
        // Extract and format data with fallbacks
        const cName = data.companyName || 'Company Name';
        const cPostalAddress = 'P.O. Box ..'; // Placeholder; replace with API data if available
        const cPhysicalAddress = data.address || 'Physical Address';
        const cTelephone =  '';
        const cEmail = data.email || 'email@example.com';
        const cWebsite = data.website || 'www.example.com';
        const tin = `TIN: ${data.tin || 'N/A'}`;
        const vrn = `VRN: ${data.vrn || 'N/A'}`;
  
        // Address structure
        const address = [
          { text: cName, fontSize: 18, bold: true, alignment: 'center' },
          {
            table: {
              headerRows: 0,
              widths: ['100%'],
              body: [[{ text: '.', fontSize: 9, fillColor: '#546f9c', height: 30 }]],
            },
            layout: 'headerLineOnly',
          },
          {
            text: `${cPhysicalAddress} ${cPostalAddress} ${cTelephone} ${cEmail} ${cWebsite}`,
            fontSize: 9,
            alignment: 'center',
          },
        ];
  
        // Document header
        const header: any = {
          columns: [
            logo,
            { width: 10, columns: [[]] },
            {
              width: 400,
              columns: [address],
            },
          ],
        };
  
        return header;
      } else {
        console.log('No data received from API.');
        return null;
      }
    } catch (error) {
      console.error('Error fetching document header:', error);
      return null;
    }
  }









  


  async getDocumentHeaderLandScape11(){

    const options = {
      headers: new HttpHeaders().set('Authorization','Bearer ' + this.auth.user.access_token),
    }

    var logo : any = await this.getLogo()

    if(logo == ''){
      logo = { text : '', width : 70, height : 70, absolutePosition : {x : 40, y : 40}}
    }else{
      logo = {image : logo, width : 70, absolutePosition : {x : 40, y : 40}}
    }

    const data = await this.http.get<IBranchReportHeader>(API_URL + '/companies/get_branch_receipt_header_by_user',options)
    .toPromise()
    .then(
      data => {
        var cName = data!.companyName
        var cPostalAddress = 'P.O. Box ..'
        var cPhysicalAddress = data!.address
        var cTelephone = ''
        var cMobile = ''
        var cFax = ''
        var cEmail = data!.email
        var cWebsite = data!.website
        var tin = 'TIN: '+data!.tin
        var vrn = 'VRN: '+data!.vrn


        var address = [
          {text : cName, fontSize : 18, bold : true, alignment : 'center'},
          {table : {
            headerRows : 0,
            widths: ['100%'],
            body : [[{text : '.', fontSize : 9, fillColor : '#546f9c', height : 30}]]
          },
          layout : 'headerLineOnly'},
          {text : cPhysicalAddress + ' ' + cPostalAddress + ' ' + cTelephone + ' ' + cEmail + ' ' + cWebsite, fontSize : 9,  alignment : 'center'},
        ]
    
        var header : any = {
          columns : 
          [
            logo,
            {width : 10, columns : [[]]},
            {
              width : 400,
              columns : [
                address
              ]
            },
          ]
        }



        
      }
    )
        
          
          
        


    

    
  }


  
  

  

  

  async getReceiptHeader(receiptNo : string){
    await this.getCompanyProfile()
    var cName = this.companyName
    var cPostalAddress = 'P.O. Box '+this.postCode
    var cPhysicalAddress = this.physicalAddress
    var cTelephone = this.telephone
    var cMobile = this.mobile
    var cFax = 'Fax: '+this.fax
    var cEmail = this.email
    var cWebsite = this.website
    var tin = 'TIN: '+this.tin
    var vrn = 'VRN: '+this.vrn
    
    // var address = [
    //   {text : cName, fontSize : 12, bold : true, alignment : 'center', width : 200},
    //   {text : cPostalAddress, fontSize : 9, alignment : 'center', width : 200},
    //   {text : cPhysicalAddress, fontSize : 9, alignment : 'center', width : 200},
    //   {text : cTelephone, fontSize : 9, alignment : 'center', width : 200},
    //   {text : cEmail, fontSize : 9, italic : true, alignment : 'center', width : 200},
    //   {text : cWebsite, fontSize : 9, italic : true, alignment : 'center', width : 200},
    //   {text : tin, fontSize : 9, italic : true, alignment : 'center', width : 200},
    //   {text : vrn, fontSize : 9, italic : true, alignment : 'center', width : 200},
    // ]

    var address = {
      headerRows : 0,
      widths : [200],
      body : [
        [{text : 'Document #: '+receiptNo, fontSize : 12, bold : true, alignment : 'right'}],
        [{text : ' ', fontSize : 7, bold : true, alignment : 'center'}],
        [{text : cName, fontSize : 12, bold : true, alignment : 'center'}],
        [{text : cPostalAddress, fontSize : 9, alignment : 'center'}],
        [{text : cPhysicalAddress, fontSize : 9, alignment : 'center'}],
        [{text : cTelephone, fontSize : 9, alignment : 'center'}],
        [{text : cEmail, fontSize : 9, italic : true, alignment : 'center'}],
        [{text : cWebsite, fontSize : 9, italic : true, alignment : 'center'}],
        // [{text : tin, fontSize : 9, italic : true, alignment : 'center'}],
        // [{text : vrn, fontSize : 9, italic : true, alignment : 'center'}]
      ]
    }
    return address
  }

  

  async getDocumentHeader(){
    await this.getCompanyProfile()
    var cName = this.companyName
    var cPostalAddress = 'P.O. Box '+this.postCode
    var cPhysicalAddress = this.physicalAddress
    var cTelephone = 'Tel: '+this.telephone
    var cMobile = 'Mob: '+this.mobile
    var cFax = 'Fax: '+this.fax
    var cEmail = 'Email: '+this.email
    var cWebsite = this.website
    var tin = 'TIN: '+this.tin
    var vrn = 'VRN: '+this.vrn

    var logo : any = await this.getLogo()

    if(logo == ''){
      logo = { text : '', width : 70, height : 70, absolutePosition : {x : 40, y : 40}}
    }else{
      logo = {image : logo, width : 70, absolutePosition : {x : 40, y : 40}}
    }

    var address = [
      {text : cName, fontSize : 18, bold : true, alignment : 'center'},
      {table : {
        headerRows : 0,
        widths: ['100%'],
        body : [[{text : '.', fontSize : 9, fillColor : '#546f9c', height : 30}]]
      },
      layout : 'headerLineOnly'},
      {text : cPhysicalAddress + ' ' + cPostalAddress + ' ' + cTelephone + ' ' + cEmail + ' ' + cWebsite, fontSize : 9,  alignment : 'center'},
    ]

    var header : any = {
      columns : 
      [
        logo,
        {width : 10, columns : [[]]},
        {
          width : 400,
          columns : [
            address
          ]
        },
      ]
    }

    return header
  }

  /** The company name, contact line and logo printed at the top of every report (common/utils/report-export.ts) */
  async getReportBrand() : Promise<{ name : string, contact : string, logo : string }> {
    await this.getCompanyProfile()
    const contact = [
      this.physicalAddress,
      this.postCode ? 'P.O. Box ' + this.postCode : '',
      this.telephone ? 'Tel: ' + this.telephone : '',
      this.email,
      this.website,
    ].filter(v => v && String(v).trim() !== '' && String(v) !== 'null').join('  ·  ')
    return { name : this.companyName ?? '', contact, logo : await this.getLogo() }
  }

  async getDocumentHeaderLandScape(){
    await this.getCompanyProfile()
    var cName = this.companyName
    var cPostalAddress = 'P.O. Box '+this.postCode
    var cPhysicalAddress = this.physicalAddress
    var cTelephone = 'Tel: '+this.telephone
    var cMobile = 'Mob: '+this.mobile
    var cFax = 'Fax: '+this.fax
    var cEmail = 'Email: '+this.email
    var cWebsite = this.website
    var tin = 'TIN: '+this.tin
    var vrn = 'VRN: '+this.vrn

    var logo : any = await this.getLogo()

    if(logo == ''){
      logo = { text : '', width : 70, height : 70, absolutePosition : {x : 40, y : 40}}
    }else{
      logo = {image : logo, width : 70, absolutePosition : {x : 40, y : 40}}
    }

    var address = [
      {text : cName, fontSize : 18, bold : true, alignment : 'center'},
      {table : {
        headerRows : 0,
        widths: ['160%'],
        body : [[{text : '.', fontSize : 9, fillColor : '#546f9c', height : 30}]]
      },
      layout : 'headerLineOnly'},
      {text : cPhysicalAddress + ' ' + cPostalAddress + ' ' + cTelephone + ' ' + cEmail + ' ' + cWebsite, fontSize : 9,  alignment : 'center'},
    ]

    var header : any = {
      columns : 
      [
        logo,
        {width : 10, columns : [[]]},
        {
          width : 400,
          columns : [
            address
          ]
        },
      ]
    }

    return header
  }

  public grant(privilege : string[]) : boolean{
    /**Allow user to perform an action if the user has that priviledge */
    var granted : boolean = false
    privilege.forEach(
      element => {
        if(this.auth.checkPrivilege(element)){
          granted = true
        }
      }
    )
    return granted
  }
  

  
}




export interface ICompany{
  logo : Byte[]
} 

export interface IBranchReceiptHeader{
  companyName : string
  branchName : string
  address : string
  location : string
  email : string
  website : string
  tin : string
  vrn : string
}

export interface IBranchReportHeader{
  companyName : string
  branchName : string
  address : string
  location : string
  email : string
  website : string
  tin : string
  vrn : string
}

