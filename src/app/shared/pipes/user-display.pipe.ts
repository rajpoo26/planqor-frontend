import { Pipe, PipeTransform } from '@angular/core';
import { UserDirectoryService } from '../../core/services/user-directory.service';

@Pipe({
  name: 'userDisplay',
  standalone: true,
  pure: false
})
export class UserDisplayPipe implements PipeTransform {
  constructor(private readonly userDirectory: UserDirectoryService) {}

  transform(value: string | null | undefined): string {
    return this.userDirectory.displayName(value);
  }
}
