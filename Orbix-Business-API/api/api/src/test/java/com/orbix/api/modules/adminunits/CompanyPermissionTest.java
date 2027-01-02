package com.orbix.api.modules.adminunits;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.context.annotation.Configuration;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.annotation.method.configuration.EnableGlobalMethodSecurity;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import com.orbix.api.modules.identityandaccess.UserService;
import com.orbix.api.security.Object_;

public class CompanyPermissionTest {

	@Configuration
	@EnableGlobalMethodSecurity(prePostEnabled = true)
	static class MethodSecurity {}

	private final CompanyService companyService = mock(CompanyService.class);
	private final AnnotationConfigApplicationContext context = new AnnotationConfigApplicationContext();
	private final SystemProfileService systemProfileService = mock(SystemProfileService.class);
	private final MockMultipartFile logo = new MockMultipartFile("logo", new byte[] { 1 });
	private CompanyResource resource;
	private SystemProfileResource profileResource;

	@BeforeEach
	public void setUp() {
		context.register(MethodSecurity.class);
		context.registerBean(CompanyResource.class, () -> new CompanyResource(companyService, mock(UserService.class)));
		context.registerBean(SystemProfileResource.class, () -> new SystemProfileResource(systemProfileService));
		context.refresh();
		profileResource = context.getBean(SystemProfileResource.class);
		resource = context.getBean(CompanyResource.class);
		RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(new MockHttpServletRequest()));
	}

	@AfterEach
	public void tearDown() {
		SecurityContextHolder.clearContext();
		RequestContextHolder.resetRequestAttributes();
		context.close();
	}

	@Test
	public void withoutTheCompanyPermissionEveryChangeIsRefused() {
		signInWith("ADMIN-ACCESS", "USER-ALL");
		assertThrows(AccessDeniedException.class, () -> resource.create(new CompanyRequestDTO(), null));
		assertThrows(AccessDeniedException.class, () -> resource.update(new CompanyRequestDTO(), null));
		assertThrows(AccessDeniedException.class, () -> resource.activate(new CompanyRequestDTO(), null));
		assertThrows(AccessDeniedException.class, () -> resource.deactivate(new CompanyRequestDTO(), null));
		verifyNoInteractions(companyService);
	}

	@Test
	public void withTheCompanyPermissionEveryChangeGoesThrough() {
		signInWith(Object_.COM); // the permission created at start-up is the one the endpoint asks for
		assertEquals(201, resource.create(new CompanyRequestDTO(), null).getStatusCodeValue());
		verify(companyService).createCompany(any(), any());
		assertEquals(201, resource.update(new CompanyRequestDTO(), null).getStatusCodeValue());
		verify(companyService).updateCompany(any(), any());
		assertEquals(201, resource.activate(new CompanyRequestDTO(), null).getStatusCodeValue());
		verify(companyService).activateCompany(any(), any());
		assertEquals(201, resource.deactivate(new CompanyRequestDTO(), null).getStatusCodeValue());
		verify(companyService).deactivateCompany(any(), any());
	}

	@Test
	public void theLogoNeedsTheCompanyPermissionToo() throws Exception {
		when(systemProfileService.getSystemProfile(any())).thenReturn(new SystemProfile());
		signInWith("ADMIN-ACCESS");
		assertThrows(AccessDeniedException.class, () -> profileResource.saveCompanyLogo(logo, null));
		verifyNoInteractions(systemProfileService);
		signInWith(Object_.COM);
		assertEquals(201, profileResource.saveCompanyLogo(logo, null).getStatusCodeValue());
		verify(systemProfileService).saveSystemProfile(any());
	}

	private static void signInWith(String... privileges) {
		SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("user", "", AuthorityUtils.createAuthorityList(privileges)));
	}
}
