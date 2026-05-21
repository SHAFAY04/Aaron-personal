import { RepositoryConstantModel } from 'src/constants/repository.constant';
import { BaseEntity, Entity, Repository, SelectQueryBuilder } from 'typeorm';

export class JoinRepositoryModel {
  Const: RepositoryConstantModel;
  IsPlural?: boolean;
  Condition?: string;
  CustomAlias?: string;
  ParentAlias?: string;
  ChildJoins?: JoinRepositoryModel[];
}

export class JoinQueryModel {
  PropertyName: string;
  Alias: string;
  ParentAlias?: string;
  Condition?: string;
}

export function ProcessJoinRepositoryModels(
  joinsCore: JoinRepositoryModel[],
  parentAlias?: string,
) {
  let joins: JoinQueryModel[] = [];

  joinsCore.forEach((jc) => {
    let newJoinQueryModel = new JoinQueryModel();
    newJoinQueryModel.PropertyName = jc.IsPlural
      ? jc.Const.pluralName
      : jc.Const.singularName;
    newJoinQueryModel.Alias = jc.CustomAlias ?? jc.Const.alias;
    newJoinQueryModel.ParentAlias = parentAlias;
    newJoinQueryModel.Condition = jc.Condition;
    joins.push(newJoinQueryModel);

    if (jc.ChildJoins && jc.ChildJoins.length > 0) {
      let childJoins = ProcessJoinRepositoryModels(
        jc.ChildJoins,
        newJoinQueryModel.Alias,
      );
      joins.push(...childJoins);
    }
  });

  return joins;
}

export function ProcessJoinQueryBuilder(query: any, joins: JoinQueryModel[]) {
  joins.forEach((j) => {
    query.leftJoinAndSelect(
      j.ParentAlias ? `${j.ParentAlias}.${j.PropertyName}` : j.PropertyName,
      j.Alias,
      j.Condition,
    );
  });

  return query;
}
