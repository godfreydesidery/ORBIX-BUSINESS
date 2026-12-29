import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { AuthService } from 'src/app/auth.service';
import { DEFAULT_CURRENCY } from 'src/app/common/utils/currency-totals';
import { environment } from 'src/environments/environment';

interface ICurrency {
  code : string
  name : string
}

// The list does not change while the app is open, so it is loaded once for every page
let loaded : ICurrency[] | null = null

/**
 * Currency box: every currency, searched by code or name. TZS unless another is chosen.
 * With [all]="true" (report filters) it may be empty, meaning every currency.
 */
@Component({
  selector: 'az-currency-select',
  standalone: true,
  imports: [CommonModule, FormsModule, NgSelectModule],
  template: `
    <ng-select [items]="currencies" bindLabel="code" bindValue="code" [searchFn]="matches" [clearable]="all"
               [placeholder]="all ? 'All currencies' : 'Currency'" notFoundText="No such currency"
               [ngModel]="value || null" (ngModelChange)="valueChange.emit($event || (all ? '' : 'TZS'))">
      <ng-template ng-label-tmp let-item="item"><span class="cur-code">{{ item.code }}</span></ng-template>
      <ng-template ng-option-tmp let-item="item">
        <span class="cur-code cur-badge">{{ item.code }}</span><span class="cur-name">{{ item.name }}</span>
      </ng-template>
    </ng-select>
  `,
  styles: [`
    :host { display: block; }
    .cur-code { font-weight: 700; color: #1f3b63; letter-spacing: .03em; }
    .cur-badge { display: inline-block; min-width: 44px; text-align: center; font-size: 12px; border-radius: 10px; padding: 1px 6px; margin-right: 8px; background: #e3eaf4; }
    .cur-name { font-size: 13px; color: #4a5560; }
    :host ::ng-deep .ng-select .ng-select-container { min-height: 38px; height: 38px; }
    :host ::ng-deep .ng-dropdown-panel { width: auto; min-width: 100%; }
    :host ::ng-deep .ng-dropdown-panel .ng-option { white-space: nowrap; min-width: 270px; }
  `]
})
export class CurrencySelectComponent implements OnInit {
  @Input() value = DEFAULT_CURRENCY
  @Output() valueChange = new EventEmitter<string>()
  @Input() all = false

  currencies : ICurrency[] = loaded ?? [{ code: DEFAULT_CURRENCY, name: 'Tanzanian Shilling' }]

  constructor(private http : HttpClient, private auth : AuthService) {}

  ngOnInit() {
    if (loaded) return
    const headers = new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    this.http.get<ICurrency[]>(environment.apiUrl + '/currencies', { headers }).subscribe({
      next: data => { if (data?.length) this.currencies = loaded = data },
      error: error => console.log(error), // TZS can still be used
    })
  }

  matches = (term : string, item : ICurrency) : boolean => {
    const t = term.trim().toLowerCase()
    return item.code.toLowerCase().includes(t) || item.name.toLowerCase().includes(t)
  }
}
