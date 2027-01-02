package com.orbix.api.exceptions;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.Configuration;
import org.springframework.mock.web.MockServletContext;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.support.AnnotationConfigWebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;

/** A refused operation must reach the user with its reason, whichever order the two handlers are found in */
public class ExceptionHandlerOrderTest {

	@Test
	public void theReasonReachesTheUserWhenTheGeneralHandlerIsFoundFirst() throws Exception {
		assertReason(GlobalExceptionHandler.class, ExceptionController.class);
	}

	@Test
	public void theReasonReachesTheUserWhenTheGeneralHandlerIsFoundLast() throws Exception {
		assertReason(ExceptionController.class, GlobalExceptionHandler.class);
	}

	private void assertReason(Class<?> first, Class<?> second) throws Exception {
		try(AnnotationConfigWebApplicationContext context = new AnnotationConfigWebApplicationContext()) {
			context.setServletContext(new MockServletContext());
			context.register(Web.class, first, second, Refusing.class);
			context.refresh();
			MockMvcBuilders.webAppContextSetup(context).build().perform(get("/refused"))
					.andExpect(status().isConflict())
					.andExpect(content().string("Invalid operation: no rate"));
		}
	}

	@Configuration
	@EnableWebMvc
	static class Web {}

	@RestController
	static class Refusing {
		@GetMapping("/refused")
		public String refused() {
			throw new InvalidOperationException("no rate");
		}
	}
}
