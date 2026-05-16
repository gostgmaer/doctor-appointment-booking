import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Response<T> {
  data: T;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, Response<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<Response<T>> {
    return next.handle().pipe(
      map((data) => {
        // Handle paginated responses
        if (data && typeof data === 'object' && 'items' in data && 'meta' in data) {
          return {
            success: true,
            data: this.cleanData(data.items),
            meta: this.cleanData(data.meta),
          };
        }

        return {
          success: true,
          data: this.cleanData(data),
        };
      }),
    );
  }

  private cleanData(data: any): any {
    if (Array.isArray(data)) {
      return data.map((item) => this.cleanData(item));
    }
    if (data !== null && typeof data === 'object') {
      const cleaned: any = {};
      for (const key in data) {
        if (key === '__v') continue;
        cleaned[key] = this.cleanData(data[key]);
      }
      return cleaned;
    }
    return data;
  }
}