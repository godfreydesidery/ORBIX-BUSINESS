package com.orbix.api.modules.adminunits;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CompanyBankAccountDTO {
	private String bankName;
	private String accountNo;
	private String accountName;
}
