import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MsgBoxService } from '@services/custom/msg-box.service';
import { AuthService } from 'src/app/auth.service';
import { ICompany, ICompanyBankAccount } from 'src/app/domain/company';
import { Byte } from 'src/custom-packages/util';
import { environment } from 'src/environments/environment';
import { isPrintableLogoFile, logoDataUrl } from 'src/app/common/utils/logo';
import { DataService } from '@services/custom/data.service';

const API_URL = environment.apiUrl;

@Component({
  selector: 'az-company',
  standalone: true,
  imports: [
    FormsModule,
    CommonModule
  ],
  templateUrl: './company.component.html',
  styleUrl: './company.component.scss'
})
export class CompanyComponent {

  /**Data */
  id : any = null
  code : string = ''
  name : string = ''
  brandName : string = ''
  contactName : string = ''
  domain : string = ''
  symbol : string = ''
  active : string = 'Inactive'

  legalType : string = ''
  industry : string = ''
  country : string = ''
  timeZone : string = ''
  foundingDate : Date
  logo : Byte[]
  tin : string = ''
  vrn : string = ''
  physicalAddress : string = ''
  postalCode : string = ''
  postalAddress : string = ''
  telephone : string = ''
  mobile : string = ''
  email : string = ''
  website : string = ''
  fax : string = ''
  bankAccounts : ICompanyBankAccount[] = []

  /**Collections */
  companies : ICompany[] = []

  constructor(
    private http :HttpClient,
    private auth : AuthService,
    private msg : MsgBoxService,
    private data : DataService
  ) {}

  ngOnInit(){
    this.getAllCompanies()
  }

  async getAllCompanies(){
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }
    this.companies = []

    await this.http.get<ICompany[]>(API_URL+'/companies', options)
    .toPromise()
    .then(
      data => {
        var sn = 1
        data?.forEach(element => {
          element.sn = sn
          this.companies.push(element)
          sn = sn + 1
        })
        console.log(data)
      }
    )
  }

  async get(id : any){
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }
    await this.http.get<ICompany>(API_URL+'/companies/get?id=' + id, options)
    .toPromise()
    .then(
      data => {
        this.showCompanyData(data!)
        console.log(data)
      }
    )
  }



  public async save(){
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }

    var company : ICompany = {
      id: this.id,
      code: this.code,
      name: this.name,
      brandName: this.brandName,
      contactName: this.contactName,
      domain: this.domain,
      active: this.active,

      symbol: this.symbol,
      legalType: this.legalType,
      industry: this.industry,
      country: this.country,
      timeZone: this.timeZone,
      foundingDate: this.foundingDate,
      logo: [],
      tin: this.tin,
      vrn: this.vrn,
      physicalAddress: this.physicalAddress,
      postalCode: this.postalCode,
      postalAddress: this.postalAddress,
      telephone: this.telephone,
      mobile: this.mobile,
      email: this.email,
      website: this.website,
      fax: this.fax,
      bankAccounts: this.bankAccounts.filter(a => !this.isBlank(a)),

      sn : 0
    }

    if(company.id === null){
      /**Create new company */
      await this.http.post<ICompany>(API_URL+'/companies/create', company, options)
      .toPromise()
      .then(
        data => {
          this.showCompanyData(data!)

          console.log(data)

          this.getAllCompanies()

          this.msg.showSuccessMessage('Company created successifully')

        }

      )
      .catch(
        error => {
          console.log(error)
          this.msg.showErrorMessage(error, 'Error')
        }
      )
    }else{
      /**Update an exiisting company */
      await this.http.post<ICompany>(API_URL+'/companies/update', company, options)
      .toPromise()
      .then(
        data => {
          this.showCompanyData(data!)

          console.log(data)

          this.getAllCompanies()

          this.msg.showSuccessMessage('Company updated successifully')
        }

      )
      .catch(
        error => {
          console.log(error)
          this.msg.showErrorMessage(error, 'Error')
        }
      )
    }
  }

  async activate(id : any){
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }

    var company = {
      id : id
    }

    await this.http.post<String>(API_URL+'/companies/activate', company, options)
      .toPromise()
      .then(
        data => {

          console.log(data)

          this.getAllCompanies()

          this.msg.showSuccessMessage('Company activated successifully')

        }

      )
      .catch(
        error => {
          console.log(error)
          this.msg.showErrorMessage(error, 'Error')
        }
      )
  }

  async deactivate(id : any){
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }

    var company = {
      id : id
    }

    await this.http.post<String>(API_URL+'/companies/deactivate', company, options)
      .toPromise()
      .then(
        data => {

          console.log(data)

          this.getAllCompanies()

          this.msg.showSuccessMessage('Company deactivated successifully')

        }

      )
      .catch(
        error => {
          console.log(error)
          this.msg.showErrorMessage(error, 'Error')
        }
      )
  }

  showCompanyData(data : ICompany){
    this.id = data?.id
    this.code = data!.code
    this.name = data!.name
    this.brandName = data!.brandName
    this.contactName = data!.contactName
    this.domain = data!.domain

    this.symbol = data!.symbol
    this.legalType = data!.legalType
    this.industry = data!.industry
    this.country = data!.country
    this.timeZone = data!.timeZone
    this.foundingDate = data!.foundingDate
    this.tin = data!.tin
    this.vrn = data!.vrn
    this.physicalAddress = data!.physicalAddress
    this.postalCode = data!.postalCode
    this.postalAddress = data!.postalAddress
    this.telephone = data!.telephone
    this.mobile = data!.mobile
    this.email = data!.email
    this.website = data!.website
    this.fax = data!.fax
    this.bankAccounts = data!.bankAccounts ?? []

    this.getLogo()
  }

  clearCompanyData(){
    this.id = null
    this.code = ''
    this.name = ''
    this.brandName = ''
    this.contactName = ''
    this.domain = ''
    this.symbol = ''
    this.legalType = ''
    this.industry = ''
    this.country = ''
    this.timeZone = ''
    this.foundingDate!
    this.tin = ''
    this.vrn = ''
    this.physicalAddress = ''
    this.postalCode = ''
    this.postalAddress = ''
    this.telephone = ''
    this.mobile = ''
    this.email = ''
    this.website = ''
    this.fax = ''
    this.bankAccounts = []
  }

  addBankAccount(){
    this.bankAccounts.push({ bankName : '', accountNo : '', accountName : '' })
  }

  removeBankAccount(index : number){
    this.bankAccounts.splice(index, 1)
  }

  private isBlank(account : ICompanyBankAccount) : boolean {
    return !account.bankName?.trim() && !account.accountNo?.trim() && !account.accountName?.trim()
  }

  /** Creating, changing, activating and deactivating a company, and its logo, need COM-ALL; the server checks it too */
  get canManage() : boolean {
    return this.auth.grant(['COM-ALL'])
  }

  /** Each account needs its bank and its number; a row left empty is not saved */
  get bankAccountsComplete() : boolean {
    return this.bankAccounts.every(a => this.isBlank(a) || (!!a.bankName?.trim() && !!a.accountNo?.trim()))
  }




  selectedFile!: File;
retrievedImage!: any;
base64Data: any;
retrieveResponse: any;
message!: string;
imageName: any;
//Gets called when the user selects an image
public onFileChanged(event : any) {
  //Select File
  this.selectedFile = event.target.files[0];
  // The printed documents can show only PNG and JPEG
  if (this.selectedFile && !isPrintableLogoFile(this.selectedFile)) {
    this.msg.showErrorMessage3('Choose a PNG or JPEG image for the logo')
    event.target.value = ''
    this.logo = null as any
  }
}
//Gets called when the user clicks on submit to upload the image
onUpload() {   
  if (!isPrintableLogoFile(this.selectedFile)) {
    this.msg.showErrorMessage3('Choose a PNG or JPEG image for the logo')
    return
  }
  let options = {
    headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
  }
  console.log(this.selectedFile);
  //FormData API provides methods and properties to allow us easily prepare form data to be sent with POST HTTP requests.
  const uploadImageData = new FormData();
  uploadImageData.append('logo', this.selectedFile, this.selectedFile.name);
  //Make a call to the Spring Boot Application to save the image
  //this.spinner.show()
  this.http.post(API_URL+'/company_profile/save_logo', uploadImageData, options)
  //.pipe(finalize(() => this.spinner.hide()))
    .subscribe(() => {
      
      //this.getCompanyProfile()
      this.msg.showSuccessMessage('Upload successiful')
      // Printed documents pick up the new logo at once
      this.data.cachedLogoToken = ''
      this.getLogo()
    },
    error =>{
      this.msg.showErrorMessage(error, 'Upload failed')
    });
    
}
  //Gets called when the user clicks on retieve image button to get the image from back end
  async getLogo() {
  //Make a call to Sprinf Boot to get the Image Bytes.
  //this.spinner.show()
  await this.http.get(API_URL+'/company_profile/get_logo', { headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token) })
  //.pipe(finalize(() => this.spinner.hide()))
  .toPromise()
    .then(
      res => {
        this.retrieveResponse = res
        this.base64Data = this.retrieveResponse.logo
        this.retrievedImage = logoDataUrl(this.base64Data) || null
      }
    )
    .catch(error => {
      console.log(error)
    })  
    
  }





}
