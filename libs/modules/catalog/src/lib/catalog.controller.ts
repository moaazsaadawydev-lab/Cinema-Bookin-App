import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CatalogService } from './catalog.service';

@ApiTags('movies')
@Controller('movies')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get()
  listMovies() {
    return this.catalogService.listMovies();
  }
}
