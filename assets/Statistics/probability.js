import { check, list, nat, number, sum } from './numbers.js'
import { Counting } from './counting.js'
import { DistributionFactory } from './distributions.js'
import { DescriptiveStatistics } from './descriptive.js'

export class ProbabilityEngine {
  constructor(library) {
    const distributions = new DistributionFactory(library)
    const counting = new Counting(distributions)
    const statistics = new DescriptiveStatistics(distributions)
    this.model = distributions.model.bind(distributions)
    this.counting = counting.calculate.bind(counting)
    this.stats = statistics.calculate.bind(statistics)
    Object.assign(this, {check, list, nat, number, sum})
  }
}
