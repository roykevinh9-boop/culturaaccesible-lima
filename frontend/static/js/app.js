import {CatalogModel} from '../../models/catalog-model.js';
import {CatalogView} from '../../views/catalog-view.js';
import {CatalogController} from '../../controllers/catalog-controller.js';
import {startHeroCarousel} from '../../controllers/hero-carousel.js';
import {ReaderController} from '../../controllers/reader-controller.js';

new ReaderController().start();
const model=new CatalogModel();
const view=new CatalogView();
const application=new CatalogController(model,view);
application.start();
startHeroCarousel(model,(id,link)=>view.onOpen(id,link));
