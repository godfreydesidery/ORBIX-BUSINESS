package com.orbix.api.modules.adminunits;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.FetchType;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.JoinColumn;
import javax.persistence.ManyToOne;
import javax.persistence.Table;

import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.ToString;

/** A bank account customers pay into, printed under Payment Details on the invoice. A company can have several */
@Entity
@Data
@NoArgsConstructor
@Table(name = "company_bank_accounts")
public class CompanyBankAccount {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(targetEntity = Company.class, fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "company_id", nullable = false, updatable = false)
	@ToString.Exclude
	@EqualsAndHashCode.Exclude
	private Company company;

	@Column(nullable = false, length = 100)
	private String bankName;
	@Column(nullable = false, length = 50)
	private String accountNo;
	@Column(length = 150)
	private String accountName;
}
