import { HttpClient, HttpContext, HttpHeaders } from '@angular/common/http'
import { Injectable } from '@angular/core'
import * as moment from "moment"
import { BehaviorSubject, Observable, firstValueFrom } from 'rxjs'
import { map } from 'rxjs/operators'
import { JwtHelperService } from '@auth0/angular-jwt'
import { DatePipe } from '@angular/common'
import { environment } from '../environments/environment';
import { IUser } from './domain/user'
import { SKIP_LOADER } from '@services/loader.interceptor'

const API_URL = environment.apiUrl;

interface IUserData{
  //alias : string
  nickname : string
  type : string
  companyId : string
  companyCode : string
  companyName : string
  branchId : string
  branchCode : string
  branchName : string
}

interface IDayData{
  bussinessDate : String
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  

  helper = new JwtHelperService()
  

  private currentUserSubject: BehaviorSubject<IUser>
  public currentUser: Observable<IUser>

  public user : {
    username : string, 
    access_token : string, 
    refresh_token : string
  } = JSON.parse(localStorage.getItem('current-user')!) 


  constructor(
    private http : HttpClient,
    private datePipe : DatePipe
    ) {
    this.currentUserSubject = new BehaviorSubject<IUser>(JSON.parse(localStorage.getItem('current-user') || '{}'));
    this.currentUser = this.currentUserSubject.asObservable()
  }

  public get currentUserValue(): IUser {
    return this.currentUserSubject.value
  }

  // The company name for the login page, as last received from the server. Kept after sign-out, unlike 'company-name'
  public get storedLoginCompanyName(): string {
    return localStorage.getItem('login-company-name') || ''
  }

  // Reads the name from the company profile and stores it for the next visit.
  // If the server can't be reached, the stored name is kept
  async loadLoginCompanyName(): Promise<string> {
    try {
      const res = await firstValueFrom(this.http.get<{ name : string }>(API_URL+'/auth/company_name', {
        context: new HttpContext().set(SKIP_LOADER, true)
      }))
      if(res?.name){
        localStorage.setItem('login-company-name', res.name)
      }
    } catch (error) {
      console.log(error)
    }
    return this.storedLoginCompanyName
  }

  loginUser(username : string, password : string){
    let user = new URLSearchParams()
    user.set('username', username)
    user.set('password', password)

    // Remove shops
    localStorage.removeItem('selected-shop-id')
    localStorage.removeItem('selected-shop-code')
    localStorage.removeItem('selected-shop-name')

    // Remove restaurants
    localStorage.removeItem('selected-restaurant-id')
    localStorage.removeItem('selected-restaurant-code')
    localStorage.removeItem('selected-restaurant-name')

    // Remove warehouses
    localStorage.removeItem('selected-warehouse-id')
    localStorage.removeItem('selected-warehouse-code')
    localStorage.removeItem('selected-warehouse-name')

    // Remove warehouses
    localStorage.removeItem('selected-bond-zone-id')
    localStorage.removeItem('selected-bond-zone-code')
    localStorage.removeItem('selected-bond-zone-name')

    // Remove workshops
    localStorage.removeItem('selected-workshop-id')
    localStorage.removeItem('selected-workshop-code')
    localStorage.removeItem('selected-workshop-name')

    //remove pharmacy data
    localStorage.removeItem('selected-pharmacy-id')
    localStorage.removeItem('selected-pharmacy-code')
    localStorage.removeItem('selected-pharmacy-name')

    //remove store data
    localStorage.removeItem('selected-store-id')
    localStorage.removeItem('selected-store-code')
    localStorage.removeItem('selected-store-name')

    let options = {
      headers: new HttpHeaders().set('Content-Type', 'application/x-www-form-urlencoded')
    }

    return this.http.post<any>(API_URL+'/login', user, options)
      .pipe(map(user => {
        // store user details and jwt token in local storage to keep user logged in between page refreshes
        localStorage.setItem('current-user', JSON.stringify(user))
       // this.currentUserSubject.next(user)
        let currentUser : {
          username : string, 
          access_token : string, 
          refresh_token : string
        } = JSON.parse(localStorage.getItem('current-user')!)

        if(this.tokenExpired(currentUser.access_token)){
          //should clear user information
          return
        }
                
        return user
      })); 

  }

  autoLogin(){
    let currentUser : {
      username : string, 
      access_token : string, 
      refresh_token : string
    } = JSON.parse(localStorage.getItem('current-user')!)
    if(!currentUser){
      return
    }

  }

  // Tells the server about the sign-out, for the audit log. Fire and forget: it never holds up or blocks the sign-out
  recordLogout(){
    try {
      let currentUser : {
        access_token : string
      } = JSON.parse(localStorage.getItem('current-user')!)
      if(!currentUser || !currentUser.access_token){
        return
      }
      let options = {
        headers: new HttpHeaders().set('Authorization', 'Bearer '+currentUser.access_token)
      }
      this.http.post(API_URL+'/logout', {}, options).subscribe({ error: () => {} })
    } catch (e) {
      // Recording must never stop the sign-out
    }
  }

  logout() {
    // remove user from local storage to log user out
    localStorage.removeItem('current-user')
    //this.currentUserSubject.next(new User('', '', new Date))
    
  }

  private tokenExpired(token: string) {
    return this.helper.isTokenExpired(token)
  }



  public async loadUserSession(username : string){
      
    let currentUser : {
      username : string, 
      access_token : string, 
      refresh_token : string,
      type : string,
      companyId : string,
      companyCode : string,
      companyName : string,
      branchId : string,
      branchCode : string,
      branchName : string
    } = JSON.parse(localStorage.getItem('current-user')!)    
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+currentUser.access_token)
    }

    await this.http.get<IUserData>(API_URL+'/users/load_user?username='+username, options)
    .toPromise()
    .then(
      data => {
        localStorage.setItem('user-name', data?.nickname!+'')  
        localStorage.setItem('username', username)  
        localStorage.setItem('user-type', data?.type!+'')
        localStorage.setItem('company-id', data?.companyId!+'')
        localStorage.setItem('company-code', data?.companyCode!+'')
        localStorage.setItem('company-name', data?.companyName!+'')
        localStorage.setItem('branch-id', data?.branchId!+'')
        localStorage.setItem('branch-code', data?.branchCode!+'')
        localStorage.setItem('branch-name', data?.branchName!+'')
      }
    )

    

    await this.http.get<IDayData>(API_URL+'/days/get_bussiness_date', options)
    .toPromise()
    .then(
      data => {
        localStorage.setItem('system-date', data?.bussinessDate!+'')        
      },
      error => {
        console.log(error)
      }
    )
    //alert('Logged in as ' + localStorage.getItem('user-type'))

   //localStorage.setItem('system-date', '2021-12-02')
  }

  public unloadUserSession(){
    localStorage.removeItem('username')
    localStorage.removeItem('user-name')
    localStorage.removeItem('user-type')
    localStorage.removeItem('system-date')
    localStorage.removeItem('company-id')
    localStorage.removeItem('company-code')
    localStorage.removeItem('company-name')
    localStorage.removeItem('branch-id')
    localStorage.removeItem('branch-code')
    localStorage.removeItem('branch-name')
  }

  private cachedAccessToken : string = ''
  private cachedDecodedToken : { privileges : string[] } | null = null

  // The token is decoded only when it changes, instead of on every privilege check
  private decodeTokenPrivileges(accessToken : string) : { privileges : string[] } | null {
    if(this.cachedDecodedToken === null || this.cachedAccessToken !== accessToken){
      this.cachedDecodedToken = this.helper.decodeToken(accessToken)
      this.cachedAccessToken = accessToken
    }
    return this.cachedDecodedToken
  }

  public checkPrivilege(priv : string) : boolean{
    /**
     * Return true if a user has a certain privilege
     */
    var granted : boolean = false
    let currentUser : {
      username : string, 
      access_token : string, 
      refresh_token : string
    } = JSON.parse(localStorage.getItem('current-user')!)
    var privs : {
      privileges : string[]
    } = this.decodeTokenPrivileges(currentUser.access_token)!

    for(let i = 0; i < privs.privileges.length; i++){
      if(privs.privileges[i] === priv){
        return true
      }
    }
    return granted
  }


  grant(privileges: string[]): boolean {
    for (const privilege of privileges) {
      if (this.checkPrivilege(privilege)) {
        return true; 
      }
    }
    return false; // Adjust return value based on logic
  }
}


