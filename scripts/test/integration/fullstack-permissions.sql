-- 隔离全栈联调权限夹具：补齐当前代码 @RequirePermission 使用但种子权限缺失的权限码。
-- 同时写入 apex_auth 授权库与 apex_system 权限/租户套餐，仅用于孤立 tmpfs 验证栈。
START TRANSACTION;
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7000,'default','admin:read','admin:read','admin-fixture','read','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97000,'admin:read','admin:read',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7001,'default','capability:usage:read','capability:usage:read','capability-fixture','read','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97001,'capability:usage:read','capability:usage:read',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7002,'default','lowcode:datasource:create','lowcode:datasource:create','lowcode-fixture','create','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97002,'lowcode:datasource:create','lowcode:datasource:create',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7003,'default','lowcode:datasource:delete','lowcode:datasource:delete','lowcode-fixture','delete','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97003,'lowcode:datasource:delete','lowcode:datasource:delete',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7004,'default','lowcode:datasource:publish','lowcode:datasource:publish','lowcode-fixture','publish','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97004,'lowcode:datasource:publish','lowcode:datasource:publish',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7005,'default','lowcode:datasource:read','lowcode:datasource:read','lowcode-fixture','read','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97005,'lowcode:datasource:read','lowcode:datasource:read',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7006,'default','lowcode:datasource:update','lowcode:datasource:update','lowcode-fixture','update','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97006,'lowcode:datasource:update','lowcode:datasource:update',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7007,'default','lowcode:form:create','lowcode:form:create','lowcode-fixture','create','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97007,'lowcode:form:create','lowcode:form:create',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7008,'default','lowcode:form:delete','lowcode:form:delete','lowcode-fixture','delete','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97008,'lowcode:form:delete','lowcode:form:delete',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7009,'default','lowcode:form:publish','lowcode:form:publish','lowcode-fixture','publish','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97009,'lowcode:form:publish','lowcode:form:publish',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7010,'default','lowcode:form:read','lowcode:form:read','lowcode-fixture','read','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97010,'lowcode:form:read','lowcode:form:read',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7011,'default','lowcode:form:update','lowcode:form:update','lowcode-fixture','update','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97011,'lowcode:form:update','lowcode:form:update',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7012,'default','lowcode:material:read','lowcode:material:read','lowcode-fixture','read','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97012,'lowcode:material:read','lowcode:material:read',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7013,'default','lowcode:model:create','lowcode:model:create','lowcode-fixture','create','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97013,'lowcode:model:create','lowcode:model:create',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7014,'default','lowcode:model:delete','lowcode:model:delete','lowcode-fixture','delete','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97014,'lowcode:model:delete','lowcode:model:delete',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7015,'default','lowcode:model:publish','lowcode:model:publish','lowcode-fixture','publish','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97015,'lowcode:model:publish','lowcode:model:publish',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7016,'default','lowcode:model:read','lowcode:model:read','lowcode-fixture','read','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97016,'lowcode:model:read','lowcode:model:read',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7017,'default','lowcode:model:update','lowcode:model:update','lowcode-fixture','update','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97017,'lowcode:model:update','lowcode:model:update',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7018,'default','lowcode:page:create','lowcode:page:create','lowcode-fixture','create','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97018,'lowcode:page:create','lowcode:page:create',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7019,'default','lowcode:page:delete','lowcode:page:delete','lowcode-fixture','delete','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97019,'lowcode:page:delete','lowcode:page:delete',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7020,'default','lowcode:page:publish','lowcode:page:publish','lowcode-fixture','publish','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97020,'lowcode:page:publish','lowcode:page:publish',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7021,'default','lowcode:page:read','lowcode:page:read','lowcode-fixture','read','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97021,'lowcode:page:read','lowcode:page:read',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7022,'default','lowcode:page:update','lowcode:page:update','lowcode-fixture','update','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97022,'lowcode:page:update','lowcode:page:update',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7023,'default','lowcode:runtime:read','lowcode:runtime:read','lowcode-fixture','read','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97023,'lowcode:runtime:read','lowcode:runtime:read',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7024,'default','open:app:manage','open:app:manage','open-fixture','manage','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97024,'open:app:manage','open:app:manage',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7025,'default','open:app:read','open:app:read','open-fixture','read','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97025,'open:app:read','open:app:read',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7026,'default','staff:manage','staff:manage','staff-fixture','manage','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97026,'staff:manage','staff:manage',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7027,'default','staff:session:revoke','staff:session:revoke','staff-fixture','revoke','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97027,'staff:session:revoke','staff:session:revoke',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7028,'default','system:api-call-log:list','system:api-call-log:list','system-fixture','list','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97028,'system:api-call-log:list','system:api-call-log:list',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7029,'default','system:audit-log:list','system:audit-log:list','system-fixture','list','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97029,'system:audit-log:list','system:audit-log:list',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7030,'default','system:auth:config:jwt:edit','system:auth:config:jwt:edit','system-fixture','edit','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97030,'system:auth:config:jwt:edit','system:auth:config:jwt:edit',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7031,'default','system:auth:config:jwt:query','system:auth:config:jwt:query','system-fixture','query','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97031,'system:auth:config:jwt:query','system:auth:config:jwt:query',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7032,'default','system:auth:config:jwt:test','system:auth:config:jwt:test','system-fixture','test','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97032,'system:auth:config:jwt:test','system:auth:config:jwt:test',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7033,'default','system:auth:config:permission:sync','system:auth:config:permission:sync','system-fixture','sync','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97033,'system:auth:config:permission:sync','system:auth:config:permission:sync',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7034,'default','system:auth:config:security:edit','system:auth:config:security:edit','system-fixture','edit','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97034,'system:auth:config:security:edit','system:auth:config:security:edit',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7035,'default','system:auth:config:security:query','system:auth:config:security:query','system-fixture','query','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97035,'system:auth:config:security:query','system:auth:config:security:query',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7036,'default','system:auth:config:session:edit','system:auth:config:session:edit','system-fixture','edit','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97036,'system:auth:config:session:edit','system:auth:config:session:edit',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7037,'default','system:auth:config:session:query','system:auth:config:session:query','system-fixture','query','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97037,'system:auth:config:session:query','system:auth:config:session:query',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7038,'default','system:config:add','system:config:add','system-fixture','add','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97038,'system:config:add','system:config:add',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7039,'default','system:config:edit','system:config:edit','system-fixture','edit','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97039,'system:config:edit','system:config:edit',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7040,'default','system:config:list','system:config:list','system-fixture','list','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97040,'system:config:list','system:config:list',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7041,'default','system:config:query','system:config:query','system-fixture','query','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97041,'system:config:query','system:config:query',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7042,'default','system:config:remove','system:config:remove','system-fixture','remove','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97042,'system:config:remove','system:config:remove',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7043,'default','system:database:datasource:create','system:database:datasource:create','system-fixture','create','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97043,'system:database:datasource:create','system:database:datasource:create',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7044,'default','system:database:datasource:delete','system:database:datasource:delete','system-fixture','delete','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97044,'system:database:datasource:delete','system:database:datasource:delete',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7045,'default','system:database:datasource:list','system:database:datasource:list','system-fixture','list','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97045,'system:database:datasource:list','system:database:datasource:list',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7046,'default','system:database:datasource:metrics','system:database:datasource:metrics','system-fixture','metrics','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97046,'system:database:datasource:metrics','system:database:datasource:metrics',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7047,'default','system:database:datasource:update','system:database:datasource:update','system-fixture','update','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97047,'system:database:datasource:update','system:database:datasource:update',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7048,'default','system:database:generate','system:database:generate','system-fixture','generate','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97048,'system:database:generate','system:database:generate',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7049,'default','system:database:info','system:database:info','system-fixture','info','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97049,'system:database:info','system:database:info',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7050,'default','system:database:test','system:database:test','system-fixture','test','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97050,'system:database:test','system:database:test',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7051,'default','system:dept:add','system:dept:add','system-fixture','add','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97051,'system:dept:add','system:dept:add',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7052,'default','system:dept:edit','system:dept:edit','system-fixture','edit','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97052,'system:dept:edit','system:dept:edit',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7053,'default','system:dept:list','system:dept:list','system-fixture','list','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97053,'system:dept:list','system:dept:list',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7054,'default','system:dept:query','system:dept:query','system-fixture','query','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97054,'system:dept:query','system:dept:query',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7055,'default','system:dept:remove','system:dept:remove','system-fixture','remove','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97055,'system:dept:remove','system:dept:remove',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7056,'default','system:dict:add','system:dict:add','system-fixture','add','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97056,'system:dict:add','system:dict:add',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7057,'default','system:dict:edit','system:dict:edit','system-fixture','edit','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97057,'system:dict:edit','system:dict:edit',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7058,'default','system:dict:list','system:dict:list','system-fixture','list','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97058,'system:dict:list','system:dict:list',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7059,'default','system:dict:query','system:dict:query','system-fixture','query','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97059,'system:dict:query','system:dict:query',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7060,'default','system:dict:remove','system:dict:remove','system-fixture','remove','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97060,'system:dict:remove','system:dict:remove',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7061,'default','system:generator:artifact:download','system:generator:artifact:download','system-fixture','download','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97061,'system:generator:artifact:download','system:generator:artifact:download',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7062,'default','system:generator:config:add','system:generator:config:add','system-fixture','add','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97062,'system:generator:config:add','system:generator:config:add',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7063,'default','system:generator:config:edit','system:generator:config:edit','system-fixture','edit','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97063,'system:generator:config:edit','system:generator:config:edit',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7064,'default','system:generator:config:list','system:generator:config:list','system-fixture','list','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97064,'system:generator:config:list','system:generator:config:list',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7065,'default','system:generator:config:remove','system:generator:config:remove','system-fixture','remove','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97065,'system:generator:config:remove','system:generator:config:remove',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7066,'default','system:generator:datasource:add','system:generator:datasource:add','system-fixture','add','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97066,'system:generator:datasource:add','system:generator:datasource:add',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7067,'default','system:generator:datasource:edit','system:generator:datasource:edit','system-fixture','edit','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97067,'system:generator:datasource:edit','system:generator:datasource:edit',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7068,'default','system:generator:datasource:list','system:generator:datasource:list','system-fixture','list','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97068,'system:generator:datasource:list','system:generator:datasource:list',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7069,'default','system:generator:datasource:remove','system:generator:datasource:remove','system-fixture','remove','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97069,'system:generator:datasource:remove','system:generator:datasource:remove',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7070,'default','system:generator:datasource:test','system:generator:datasource:test','system-fixture','test','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97070,'system:generator:datasource:test','system:generator:datasource:test',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7071,'default','system:generator:generate','system:generator:generate','system-fixture','generate','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97071,'system:generator:generate','system:generator:generate',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7072,'default','system:generator:history:list','system:generator:history:list','system-fixture','list','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97072,'system:generator:history:list','system:generator:history:list',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7073,'default','system:generator:preflight','system:generator:preflight','system-fixture','preflight','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97073,'system:generator:preflight','system:generator:preflight',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7074,'default','system:generator:preview','system:generator:preview','system-fixture','preview','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97074,'system:generator:preview','system:generator:preview',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7075,'default','system:generator:table:list','system:generator:table:list','system-fixture','list','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97075,'system:generator:table:list','system:generator:table:list',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7076,'default','system:generator:task:cancel','system:generator:task:cancel','system-fixture','cancel','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97076,'system:generator:task:cancel','system:generator:task:cancel',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7077,'default','system:generator:task:create','system:generator:task:create','system-fixture','create','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97077,'system:generator:task:create','system:generator:task:create',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7078,'default','system:generator:task:read','system:generator:task:read','system-fixture','read','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97078,'system:generator:task:read','system:generator:task:read',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7079,'default','system:generator:template:list','system:generator:template:list','system-fixture','list','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97079,'system:generator:template:list','system:generator:template:list',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7080,'default','system:job:add','system:job:add','system-fixture','add','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97080,'system:job:add','system:job:add',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7081,'default','system:job:edit','system:job:edit','system-fixture','edit','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97081,'system:job:edit','system:job:edit',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7082,'default','system:job:list','system:job:list','system-fixture','list','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97082,'system:job:list','system:job:list',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7083,'default','system:job:query','system:job:query','system-fixture','query','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97083,'system:job:query','system:job:query',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7084,'default','system:job:remove','system:job:remove','system-fixture','remove','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97084,'system:job:remove','system:job:remove',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7085,'default','system:job:run','system:job:run','system-fixture','run','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97085,'system:job:run','system:job:run',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7086,'default','system:keycloak:status','system:keycloak:status','system-fixture','status','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97086,'system:keycloak:status','system:keycloak:status',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7087,'default','system:keycloak:sync','system:keycloak:sync','system-fixture','sync','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97087,'system:keycloak:sync','system:keycloak:sync',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7088,'default','system:keycloak:user:sync','system:keycloak:user:sync','system-fixture','sync','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97088,'system:keycloak:user:sync','system:keycloak:user:sync',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7089,'default','system:log:business:query','system:log:business:query','system-fixture','query','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97089,'system:log:business:query','system:log:business:query',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7090,'default','system:log:login:list','system:log:login:list','system-fixture','list','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97090,'system:log:login:list','system:log:login:list',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7091,'default','system:log:runtime:query','system:log:runtime:query','system-fixture','query','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97091,'system:log:runtime:query','system:log:runtime:query',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7092,'default','system:login-log:list','system:login-log:list','system-fixture','list','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97092,'system:login-log:list','system:login-log:list',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7093,'default','system:menu:add','system:menu:add','system-fixture','add','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97093,'system:menu:add','system:menu:add',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7094,'default','system:menu:edit','system:menu:edit','system-fixture','edit','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97094,'system:menu:edit','system:menu:edit',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7095,'default','system:menu:list','system:menu:list','system-fixture','list','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97095,'system:menu:list','system:menu:list',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7096,'default','system:menu:query','system:menu:query','system-fixture','query','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97096,'system:menu:query','system:menu:query',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7097,'default','system:menu:remove','system:menu:remove','system-fixture','remove','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97097,'system:menu:remove','system:menu:remove',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7098,'default','system:monitor:view','system:monitor:view','system-fixture','view','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97098,'system:monitor:view','system:monitor:view',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7099,'default','system:oauth2:client:create','system:oauth2:client:create','system-fixture','create','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97099,'system:oauth2:client:create','system:oauth2:client:create',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7100,'default','system:oauth2:client:delete','system:oauth2:client:delete','system-fixture','delete','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97100,'system:oauth2:client:delete','system:oauth2:client:delete',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7101,'default','system:oauth2:client:list','system:oauth2:client:list','system-fixture','list','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97101,'system:oauth2:client:list','system:oauth2:client:list',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7102,'default','system:oauth2:client:query','system:oauth2:client:query','system-fixture','query','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97102,'system:oauth2:client:query','system:oauth2:client:query',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7103,'default','system:oauth2:client:secret:reset','system:oauth2:client:secret:reset','system-fixture','reset','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97103,'system:oauth2:client:secret:reset','system:oauth2:client:secret:reset',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7104,'default','system:oauth2:client:update','system:oauth2:client:update','system-fixture','update','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97104,'system:oauth2:client:update','system:oauth2:client:update',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7105,'default','system:online-user:list','system:online-user:list','system-fixture','list','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97105,'system:online-user:list','system:online-user:list',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7106,'default','system:operations:health:export:task:create','system:operations:health:export:task:create','system-fixture','create','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97106,'system:operations:health:export:task:create','system:operations:health:export:task:create',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7107,'default','system:operations:health:export:task:read','system:operations:health:export:task:read','system-fixture','read','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97107,'system:operations:health:export:task:read','system:operations:health:export:task:read',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7108,'default','system:operations:health:read','system:operations:health:read','system-fixture','read','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97108,'system:operations:health:read','system:operations:health:read',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7109,'default','system:operations:health:snapshot:create','system:operations:health:snapshot:create','system-fixture','create','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97109,'system:operations:health:snapshot:create','system:operations:health:snapshot:create',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7110,'default','system:operations:health:snapshot:export','system:operations:health:snapshot:export','system-fixture','export','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97110,'system:operations:health:snapshot:export','system:operations:health:snapshot:export',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7111,'default','system:operations:health:snapshot:list','system:operations:health:snapshot:list','system-fixture','list','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97111,'system:operations:health:snapshot:list','system:operations:health:snapshot:list',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7112,'default','system:operations:health:tenant:read','system:operations:health:tenant:read','system-fixture','read','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97112,'system:operations:health:tenant:read','system:operations:health:tenant:read',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7113,'default','system:permission:create','system:permission:create','system-fixture','create','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97113,'system:permission:create','system:permission:create',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7114,'default','system:permission:list','system:permission:list','system-fixture','list','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97114,'system:permission:list','system:permission:list',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7115,'default','system:permission:remove','system:permission:remove','system-fixture','remove','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97115,'system:permission:remove','system:permission:remove',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7116,'default','system:permission:update','system:permission:update','system-fixture','update','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97116,'system:permission:update','system:permission:update',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7117,'default','system:role:create','system:role:create','system-fixture','create','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97117,'system:role:create','system:role:create',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7118,'default','system:role:list','system:role:list','system-fixture','list','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97118,'system:role:list','system:role:list',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7119,'default','system:role:remove','system:role:remove','system-fixture','remove','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97119,'system:role:remove','system:role:remove',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7120,'default','system:role:update','system:role:update','system-fixture','update','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97120,'system:role:update','system:role:update',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7121,'default','system:search:query','system:search:query','system-fixture','query','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97121,'system:search:query','system:search:query',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7122,'default','system:search:rebuild','system:search:rebuild','system-fixture','rebuild','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97122,'system:search:rebuild','system:search:rebuild',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7123,'default','system:sso:auditlog:list','system:sso:auditlog:list','system-fixture','list','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97123,'system:sso:auditlog:list','system:sso:auditlog:list',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7124,'default','system:sso:auditlog:stat','system:sso:auditlog:stat','system-fixture','stat','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97124,'system:sso:auditlog:stat','system:sso:auditlog:stat',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7125,'default','system:sso:provider:add','system:sso:provider:add','system-fixture','add','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97125,'system:sso:provider:add','system:sso:provider:add',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7126,'default','system:sso:provider:edit','system:sso:provider:edit','system-fixture','edit','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97126,'system:sso:provider:edit','system:sso:provider:edit',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7127,'default','system:sso:provider:list','system:sso:provider:list','system-fixture','list','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97127,'system:sso:provider:list','system:sso:provider:list',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7128,'default','system:sso:provider:metadata','system:sso:provider:metadata','system-fixture','metadata','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97128,'system:sso:provider:metadata','system:sso:provider:metadata',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7129,'default','system:sso:provider:query','system:sso:provider:query','system-fixture','query','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97129,'system:sso:provider:query','system:sso:provider:query',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7130,'default','system:sso:provider:remove','system:sso:provider:remove','system-fixture','remove','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97130,'system:sso:provider:remove','system:sso:provider:remove',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7131,'default','system:sso:provider:test','system:sso:provider:test','system-fixture','test','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97131,'system:sso:provider:test','system:sso:provider:test',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7132,'default','system:sso:session:list','system:sso:session:list','system-fixture','list','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97132,'system:sso:session:list','system:sso:session:list',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7133,'default','system:sso:session:revoke','system:sso:session:revoke','system-fixture','revoke','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97133,'system:sso:session:revoke','system:sso:session:revoke',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7134,'default','system:sso:session:stat','system:sso:session:stat','system-fixture','stat','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97134,'system:sso:session:stat','system:sso:session:stat',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7135,'default','system:user:list','system:user:list','system-fixture','list','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97135,'system:user:list','system:user:list',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7136,'default','tenant:create','tenant:create','tenant-fixture','create','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97136,'tenant:create','tenant:create',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7137,'default','tenant:lifecycle','tenant:lifecycle','tenant-fixture','lifecycle','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97137,'tenant:lifecycle','tenant:lifecycle',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7138,'default','tenant:package:create','tenant:package:create','tenant-fixture','create','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97138,'tenant:package:create','tenant:package:create',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7139,'default','tenant:package:read','tenant:package:read','tenant-fixture','read','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97139,'tenant:package:read','tenant:package:read',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7140,'default','tenant:package:update','tenant:package:update','tenant-fixture','update','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97140,'tenant:package:update','tenant:package:update',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7141,'default','tenant:quota','tenant:quota','tenant-fixture','quota','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97141,'tenant:quota','tenant:quota',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_permission (id,tenant_id,code,name,resource,action,description,enabled,created_at,updated_at) VALUES (7142,'default','tenant:read','tenant:read','tenant-fixture','read','isolated fullstack e2e fixture',1,NOW(),NOW());
INSERT IGNORE INTO apex_system.sys_permission (id,name,code,type,status,version,deleted) VALUES (97142,'tenant:read','tenant:read',1,1,0,0);
INSERT IGNORE INTO apex_auth.auth_role_permission (id,tenant_id,role_id,permission_id,created_at) SELECT 900000 + p.id,'default',1,p.id,NOW() FROM apex_auth.auth_permission p WHERE p.tenant_id='default';
UPDATE apex_system.sys_tenant_package SET permission_codes = (SELECT COALESCE(CAST(JSON_ARRAYAGG(code) AS JSON), JSON_ARRAY()) FROM apex_system.sys_permission WHERE deleted=0) WHERE deleted=0;
COMMIT;

-- 同步补齐 apex_system 本地角色权限，覆盖本地/统一授权两种权限检查路径
START TRANSACTION;
INSERT IGNORE INTO apex_system.sys_role_permission (id, role_id, permission_id, version, deleted)
SELECT 950000 + ROW_NUMBER() OVER (ORDER BY r.id, p.id), r.id, p.id, 0, 0
FROM apex_system.sys_role r
CROSS JOIN apex_system.sys_permission p
WHERE r.deleted = 0 AND r.status = 1 AND p.deleted = 0 AND p.status = 1
  AND EXISTS (
    SELECT 1 FROM apex_system.sys_user_role ur
    JOIN apex_system.sys_user u ON u.id = ur.user_id AND u.username = 'admin' AND u.deleted = 0
    WHERE ur.role_id = r.id AND ur.deleted = 0
  );
COMMIT;

-- 办公协同收件人夹具：绑定管理员认证用户 1001 为默认租户在职员工
START TRANSACTION;
INSERT INTO apex_office.off_employee
  (employee_code, employee_name, dept_id, dept_name, status, user_id, tenant_id, deleted, version)
SELECT 'E2E_ADMIN', 'E2E Admin', 0, 'E2E', 'ACTIVE', 1001, 'default', 0, 0
WHERE NOT EXISTS (
  SELECT 1 FROM apex_office.off_employee
  WHERE tenant_id = 'default' AND user_id = 1001 AND deleted = 0
);
COMMIT;

-- 补齐菜单路由权限码（仅页面菜单，跳过按钮），避免动态路由 meta.perms 校验误拒
START TRANSACTION;
INSERT IGNORE INTO apex_system.sys_permission (id, name, code, type, status, version, deleted)
SELECT 1980000 + ROW_NUMBER() OVER (ORDER BY t.perms), t.perms, t.perms, 1, 1, 0, 0
FROM (
  SELECT DISTINCT TRIM(perms) AS perms FROM apex_system.sys_menu
  WHERE menu_type <> 2 AND deleted = 0 AND perms IS NOT NULL AND TRIM(perms) <> ''
) t
WHERE NOT EXISTS (
  SELECT 1 FROM apex_system.sys_permission p
  WHERE p.code COLLATE utf8mb4_general_ci = t.perms COLLATE utf8mb4_general_ci
);
INSERT IGNORE INTO apex_auth.auth_permission
  (id, tenant_id, code, name, resource, action, description, enabled, created_at, updated_at)
SELECT 1800000 + ROW_NUMBER() OVER (ORDER BY t.perms), 'default', t.perms, t.perms,
       SUBSTRING_INDEX(t.perms, ':', 1), SUBSTRING_INDEX(t.perms, ':', -1),
       'isolated fullstack e2e menu permission fixture', 1, NOW(), NOW()
FROM (
  SELECT DISTINCT TRIM(perms) AS perms FROM apex_system.sys_menu
  WHERE menu_type <> 2 AND deleted = 0 AND perms IS NOT NULL AND TRIM(perms) <> ''
) t
WHERE NOT EXISTS (
  SELECT 1 FROM apex_auth.auth_permission p
  WHERE p.tenant_id = 'default'
    AND p.code COLLATE utf8mb4_general_ci = t.perms COLLATE utf8mb4_general_ci
);
INSERT IGNORE INTO apex_auth.auth_role_permission (id, tenant_id, role_id, permission_id, created_at)
SELECT 19000000 + p.id, 'default', 1, p.id, NOW()
FROM apex_auth.auth_permission p
WHERE p.tenant_id = 'default'
  AND NOT EXISTS (
    SELECT 1 FROM apex_auth.auth_role_permission rp
    WHERE rp.tenant_id = 'default' AND rp.role_id = 1 AND rp.permission_id = p.id
  );
UPDATE apex_system.sys_tenant_package
SET permission_codes = (SELECT COALESCE(CAST(JSON_ARRAYAGG(code) AS JSON), JSON_ARRAY())
                        FROM apex_system.sys_permission WHERE deleted = 0)
WHERE deleted = 0;
INSERT IGNORE INTO apex_system.sys_role_permission (id, role_id, permission_id, version, deleted)
SELECT 300000000 + r.id * 10000000 + p.id, r.id, p.id, 0, 0
FROM apex_system.sys_role r
CROSS JOIN apex_system.sys_permission p
WHERE r.deleted = 0 AND r.status = 1 AND p.deleted = 0 AND p.status = 1
  AND EXISTS (
    SELECT 1 FROM apex_system.sys_user_role ur
    JOIN apex_system.sys_user u ON u.id = ur.user_id AND u.username = 'admin' AND u.deleted = 0
    WHERE ur.role_id = r.id AND ur.deleted = 0
  )
  AND NOT EXISTS (
    SELECT 1 FROM apex_system.sys_role_permission rp
    WHERE rp.role_id = r.id AND rp.permission_id = p.id AND rp.deleted = 0
  );
COMMIT;

-- 隔离全栈空库缺少 JWT 配置初始化行，补默认租户配置以验证认证配置查询/更新契约
INSERT IGNORE INTO apex_system.sys_jwt_config
  (id, issuer, secret_key, access_token_ttl, refresh_token_ttl, algorithm,
   enabled, tenant_id, create_time, update_time, version, deleted)
VALUES (980001, 'apex', 'fullstack-e2e-placeholder', 3600, 86400, 'RS256',
        1, 'default', NOW(), NOW(), 0, 0);

-- 隔离全栈空库缺少会话/安全策略配置初始化行，补默认租户配置以验证认证配置查询/更新契约
INSERT IGNORE INTO apex_system.sys_session_config (id, tenant_id)
VALUES (980002, 'default');
INSERT IGNORE INTO apex_system.sys_security_policy (id, tenant_id)
VALUES (980003, 'default');
