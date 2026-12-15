import { Module } from "@nestjs/common";
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from "@nestjs/core";
import { AllExceptionsFilter } from "../presentation/http/filters/all-exceptions.filter.js";
import { HealthController } from "../presentation/http/health.controller.js";
import { RequestLoggingInterceptor } from "../presentation/http/interceptors/request-logging.interceptor.js";
import { TransformResponseInterceptor } from "../presentation/http/interceptors/transform-response.interceptor.js";
import { AppValidationPipe } from "../presentation/http/pipes/app-validation.pipe.js";
import { TrimStringsPipe } from "../presentation/http/pipes/trim-strings.pipe.js";
// zealakit-protocol-imports

@Module({
  imports: [
    // zealakit-protocol-modules
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_INTERCEPTOR, useClass: RequestLoggingInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TransformResponseInterceptor },
    { provide: APP_PIPE, useClass: AppValidationPipe },
    { provide: APP_PIPE, useClass: TrimStringsPipe },
    // zealakit-protocol-providers
  ],
})
export class AppModule {}
