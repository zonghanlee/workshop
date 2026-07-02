import { Component, signal, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { SnipService, LinkRecord } from './snip.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit {
  private snip = inject(SnipService);

  readonly inputUrl = signal('');
  readonly urlError = signal('');
  readonly submitting = signal(false);
  readonly lastShortUrl = signal('');
  readonly apiError = signal('');
  readonly links = signal<LinkRecord[]>([]);

  ngOnInit(): void {
    this.loadLinks();
  }

  private validateUrl(url: string): boolean {
    try {
      const u = new URL(url);
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch {
      return false;
    }
  }

  submit(): void {
    const url = this.inputUrl().trim();
    this.urlError.set('');
    this.apiError.set('');
    this.lastShortUrl.set('');

    if (!url) {
      this.urlError.set('URL is required.');
      return;
    }
    if (!this.validateUrl(url)) {
      this.urlError.set('Must be a valid http:// or https:// URL.');
      return;
    }

    this.submitting.set(true);
    this.snip.postLink(url).subscribe({
      next: (link) => {
        this.lastShortUrl.set(link.shortUrl);
        this.inputUrl.set('');
        this.submitting.set(false);
        this.loadLinks();
      },
      error: (err: HttpErrorResponse) => {
        this.apiError.set(err.error?.error ?? err.message ?? 'Request failed.');
        this.submitting.set(false);
      }
    });
  }

  loadLinks(): void {
    this.snip.getLinks().subscribe({
      next: (links) => this.links.set(links),
      error: () => {}
    });
  }
}
