using { nl.qualiture.recipes as db } from '../db/schema';

@title               : 'CAP Service'
@path                : '/service'
@Core.LongDescription: 'A simple CAP TypeScript template service.'
service Service {
    entity SomeEntities as projection on db.SomeEntity;

    function sayHello( name: String ) returns String;
}
