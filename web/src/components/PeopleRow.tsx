import { PeopleList, SeeEveryone } from "./people";

/** The most photographed people, above the photos. */
export function PeopleRow() {
  return (
    <section className="people-row">
      <div className="people-row-h"><h2>People</h2><SeeEveryone /></div>
      <PeopleList layout="row" limit={60} />
    </section>
  );
}
