import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface LinkRecord {
  code: string;
  url: string;
  shortUrl: string;
  hits: number;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class SnipService {
  private http = inject(HttpClient);
  private base = 'http://localhost:3000';

  postLink(url: string): Observable<LinkRecord> {
    return this.http.post<LinkRecord>(`${this.base}/api/links`, { url });
  }

  getLinks(): Observable<LinkRecord[]> {
    return this.http.get<LinkRecord[]>(`${this.base}/api/links`);
  }
}
