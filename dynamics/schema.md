# PIM schema from Dynamics

24 tables, 48 links between them.

```mermaid
erDiagram
  cr31c_rit_portalorigincountry ||--o{ zp_product : "zp_attribute_factorylocation"
  cr31c_rit_portalpackagingtype ||--o{ zp_product : "zp_attribute_packagingtype"
  zp_modeoftransport ||--o{ zp_product : "zp_modeoftransport"
  zp_productcategory ||--o{ zp_product : "zp_productcategory"
  zp_productgroup ||--o{ zp_product : "zp_productgroup"
  zp_productsubgroup ||--o{ zp_product : "zp_productsubgroup"
  zp_productcategory ||--o{ zp_product : "zc_category"
  rit_productclassgroup ||--o{ zp_product : "zc_classgroup"
  rit_divisionmaster ||--o{ zp_product : "zc_division"
  rit_productsubcategory ||--o{ zp_product : "zc_subcategory"
  cr31c_rit_portalorigincountry ||--o{ zp_product : "zp_attribute_portoforigin"
  cr31c_vwportalcommoditycode ||--o{ zp_product : "zp_attribute_intrastatcommcode"
  cr31c_rit_portalorigincountry ||--o{ zp_product : "zp_attribute_countryoforigin"
  rit_entitymaster ||--o{ zp_product : "zp_zeusentity"
  rit_productcategory ||--o{ zp_product : "cr31c_category"
  rit_productapplication ||--o{ zp_product : "zc_application"
  rit_productmaterialtype ||--o{ zp_product : "zc_materialtype"
  rit_productcategory ||--o{ zp_product : "zc_newcategory"
  cr31c_rit_vwportalbuyer ||--o{ zp_product : "zp_salesperson"
  cr744_productuommaster ||--o{ zp_product : "cr744_erpbaseumshortdescription"
  zp_zeusproductrawmaterialbreakdown }o--o{ zp_product : "zp_zeusproductrawmaterialbreakdown_zp_p"
  rit_divisionmaster ||--o{ rit_productclassgroup : "rit_division"
  rit_productapplication }o--o{ rit_divisionmaster : "zc_rit_productapplication_rit_divisionmast"
  rit_divisionmaster ||--o{ rit_productsubcategory : "rit_division"
  rit_productcategory ||--o{ rit_productsubcategory : "rit_category"
  rit_productclassgroup ||--o{ rit_productsubcategory : "rit_classgroup"
  rit_divisionmaster ||--o{ rit_productcategory : "rit_division"
  rit_productclassgroup ||--o{ rit_productcategory : "rit_classgroup"
  rit_productcategory ||--o{ rit_productapplication : "zc_ncategory"
  rit_productclassgroup ||--o{ rit_productapplication : "zc_nclassgroup"
  rit_divisionmaster ||--o{ rit_productapplication : "zc_ndivision"
  rit_productsubcategory ||--o{ rit_productapplication : "zc_nsubcategory"
  rit_divisionmaster ||--o{ rit_productmaterialtype : "cr744_division"
  rit_productcategory ||--o{ rit_productmaterialtype : "zc_newcategory"
  rit_productclassgroup ||--o{ rit_productmaterialtype : "zc_newclassgroup"
  rit_productsubcategory ||--o{ rit_productmaterialtype : "zc_newsubcategory"
  rit_entitymaster ||--o{ cr31c_rit_vwportalbuyer : "cr744_entity_code"
  zp_zeusproductmaterialcategory ||--o{ zp_zeusproductmaterialbreakdown : "zp_category"
  zp_product ||--o{ zp_zeusproductmaterialbreakdown : "zp_product"
  zp_zeusproductmaterial ||--o{ zp_zeusproductmaterialbreakdown : "zp_material"
  cr31c_rit_portalorigincountry ||--o{ zp_zeusproductmaterialbreakdown : "zp_countryoforigin"
  zp_product ||--o{ zp_zeusproductrawmaterialbreakdown : "zp_finishedproduct"
  zp_product ||--o{ zp_zeusproductrawmaterialbreakdown : "zp_recipeproduct"
  zp_product ||--o{ zp_supplierstockregistrationprocess : "bpf_zp_productid"
  product ||--o{ zc_agorapim : "zc_product"
  zp_product ||--o{ zc_agorapim : "zc_zeusproduct"
  zp_zeusproductmaterial ||--o{ zp_zeusproductmaterialcategory : "zp_material"
  product ||--o{ product : "parentproductid"
```

## Zeus Product (`zp_product`) · custom

| Field | Name | Type | Required | Custom | Choices / points to |
|---|---|---|---|---|---|
| `cr31c_category` | Category | Lookup |  | yes | → rit_productcategory |
| `cr744_erpbaseumshortdescription` | ERP Base UM short description | Lookup | yes | yes | → cr744_productuommaster |
| `cr744_packagingtype` | Packaging Type | String |  | yes |  |
| `createdby` | Created By | Lookup |  |  | → systemuser |
| `createdon` | Created On | DateTime |  |  |  |
| `createdonbehalfby` | Created By (Delegate) | Lookup |  |  | → systemuser |
| `importsequencenumber` | Import Sequence Number | Integer |  |  |  |
| `modifiedby` | Modified By | Lookup |  |  | → systemuser |
| `modifiedon` | Modified On | DateTime |  |  |  |
| `modifiedonbehalfby` | Modified By (Delegate) | Lookup |  |  | → systemuser |
| `overriddencreatedon` | Record Created On | DateTime |  |  |  |
| `ownerid` | Owner | Owner | yes |  | → owner |
| `owningbusinessunit` | Owning Business Unit | Lookup |  |  | → businessunit |
| `owningteam` | Owning Team | Lookup |  |  | → team |
| `owninguser` | Owning User | Lookup |  |  | → systemuser |
| `processid` | Process Id | Uniqueidentifier |  |  |  |
| `rit_othercommoditycode` | Other Commodity Code | String |  | yes |  |
| `stageid` | (Deprecated) Stage Id | Uniqueidentifier |  |  |  |
| `statecode` | Status | State | yes |  | 0=Active, 1=Inactive |
| `statuscode` | Status Reason | Status |  |  | 1=Active, 2=Inactive |
| `timezoneruleversionnumber` | Time Zone Rule Version Number | Integer |  |  |  |
| `traversedpath` | (Deprecated) Traversed Path | String |  |  |  |
| `utcconversiontimezonecode` | UTC Conversion Time Zone Code | Integer |  |  |  |
| `versionnumber` | Version Number | BigInt |  |  |  |
| `zc_application` | Application | Lookup | yes | yes | → rit_productapplication |
| `zc_category` | Category | Lookup |  | yes | → zp_productcategory |
| `zc_choicestockdepartment` | Stock Department | Picklist | yes | yes | 489730000=Agri, 489730001=Aldar, 489730002=Belfast, 489730003=Essentials, 489730004=Foodservice, 489730005=Hardware, 489730006=Industrial, 489730007=JHamiltons, 489730008=JJOTooles, 489730009=McLernon, 489730010=PackCentre, 489730011=Services, 489730012= Limerick, 489730013=RawMaterial, 489730014=Production, 489730015=SparePart, 489730016=Promo |
| `zc_classgroup` | Class Group | Lookup | yes | yes | → rit_productclassgroup |
| `zc_co2footprintkg` |  CO2 Footprint/Kg | Decimal |  | yes |  |
| `zc_division` | Division | Lookup | yes | yes | → rit_divisionmaster |
| `zc_erpbaseumshortdescription` | (Deprecated)ERP Base UM short description | String | yes | yes |  |
| `zc_eudrinscope` | EUDR In Scope | Boolean |  | yes |  |
| `zc_fcmfoodcontactmaterial` | FCM (Food contact Material) | Boolean |  | yes |  |
| `zc_is_ai_enriched` | Is AI Enriched | Boolean |  | yes |  |
| `zc_locallanguagedescription` | Local language description | String | yes | yes |  |
| `zc_materialbreakdownsummary` | Material Breakdown Summary | String |  | yes |  |
| `zc_materialtype` | Material Type | Lookup | yes | yes | → rit_productmaterialtype |
| `zc_newcategory` | Category | Lookup | yes | yes | → rit_productcategory |
| `zc_packagingtypeumdescription` | Packaging type (UM description) | Memo |  | yes |  |
| `zc_productspecialattribute` | Product special attribute | Picklist |  | yes | 489730000=MANUAL USE, 489730001=FOLDED |
| `zc_productthicknessunit` | Unit | Picklist |  | yes | 128700000=m, 128700001=mm, 128700002=cm, 128700003=dm |
| `zc_sectionheaderdummy` | SectionHeaderDummy | String |  | yes |  |
| `zc_specsheetgeneratingsince` | specsheetgeneratingsince | DateTime |  | yes |  |
| `zc_subcategory` | Sub-Category  | Lookup | yes | yes | → rit_productsubcategory |
| `zc_supplieraccountnumber` | Supplier account number | String | yes | yes |  |
| `zc_supplierproductcode` | Supplier product code | String |  | yes |  |
| `zc_supsingleuseplastic` | SUP (Single Use Plastic)  | Boolean |  | yes |  |
| `zc_thickunit` | Unit | Picklist |  | yes | 489730000=mm, 489730001=gsm, 489730002=microns |
| `zc_uniquestockcode` | Unique Stock Code | String |  | yes |  |
| `zc_volumebaseum` | Volume (Base UM - M³) | Decimal | yes | yes |  |
| `zp_affectedbysup` | Affected by Sup | Boolean |  | yes |  |
| `zp_attribute_applicablelegislations` | Applicable Legislations and ARA | Memo |  | yes |  |
| `zp_attribute_application` | Application | String |  | yes |  |
| `zp_attribute_brand` | Brand | String | yes | yes |  |
| `zp_attribute_capacity` | Capacity | String | yes | yes |  |
| `zp_attribute_casedimh` | Case Dim H (MM) | Decimal | yes | yes |  |
| `zp_attribute_casediml` | Case Dim L (MM) | Decimal | yes | yes |  |
| `zp_attribute_casedimw` | Case Dim W (MM) | Decimal | yes | yes |  |
| `zp_attribute_casequantity` | Case Quantity | Integer | yes | yes |  |
| `zp_attribute_certifications` | Certifications | Virtual |  | yes | 128700000=BRC, 128700001=ISO, 128700002=FSC, 128700003=PEFC, 128700004=FSSC22000, 128700005=IFS, 128700006=Rainforest Alliance, 128700007=Sedex, 128700008=ISCC, 489730001=PFAS, 489730002=PPWR |
| `zp_attribute_color` | Color | String | yes | yes |  |
| `zp_attribute_countryoforigin` | Country of Origin | Lookup |  | yes | → cr31c_rit_portalorigincountry |
| `zp_attribute_disrequired` | DIS Required | Picklist |  | yes | 128700000=No DIS Required, 128700001=1 DIS Required, 128700002=2 DIS Required, 128700003=3 DIS Required, 128700004=4 DIS Required, 128700005=5 DIS Required |
| `zp_attribute_factorylocation` | Factory Location | Lookup |  | yes | → cr31c_rit_portalorigincountry |
| `zp_attribute_grossweight` | Gross Weight (KG) | Decimal | yes | yes |  |
| `zp_attribute_highresolutionpic1id` |  | Uniqueidentifier |  | yes |  |
| `zp_attribute_highresolutionpic2id` |  | Uniqueidentifier |  | yes |  |
| `zp_attribute_highresolutionpic3id` |  | Uniqueidentifier |  | yes |  |
| `zp_attribute_highresolutionpic4id` |  | Uniqueidentifier |  | yes |  |
| `zp_attribute_innerbarcode` | Inner Bar Code | String |  | yes |  |
| `zp_attribute_innerspercase` | Inners Per  Case | Integer |  | yes |  |
| `zp_attribute_intrastatcommcode` | Intrastat/Commodity Code | Lookup |  | yes | → cr31c_vwportalcommoditycode |
| `zp_attribute_layerquantity` | Layer Quantity | Integer |  | yes |  |
| `zp_attribute_material` | (Deprecated)Material | String |  | yes |  |
| `zp_attribute_material1` | (Deprecated)Material 1 | String |  | yes |  |
| `zp_attribute_material2` | (Deprecated)Material 2 | String |  | yes |  |
| `zp_attribute_materialb` | (Deprecated)Material B | String |  | yes |  |
| `zp_attribute_materialb_1` | (Deprecated)Material B_1 | String |  | yes |  |
| `zp_attribute_materialb_2` | (Deprecated)Material B_2 | String |  | yes |  |
| `zp_attribute_materialb_3` | (Deprecated)Material B_3 | String |  | yes |  |
| `zp_attribute_materrial3` | (Deprecated)Materrial 3 | String |  | yes |  |
| `zp_attribute_netmass` | Net weight (KG) | Decimal | yes | yes |  |
| `zp_attribute_packagingtype` | (Deprecated)Packaging Type | Lookup |  | yes | → cr31c_rit_portalpackagingtype |
| `zp_attribute_palletgrossweight` | Pallet Gross Weight (KG) | Decimal |  | yes |  |
| `zp_attribute_palletheight` | Pallet Height (MM) | Integer |  | yes |  |
| `zp_attribute_palletquantity` | Pallet Quantity | Integer |  | yes |  |
| `zp_attribute_portoforigin` | Port of Origin Country | Lookup |  | yes | → cr31c_rit_portalorigincountry |
| `zp_attribute_productdimensionh` | Product Dimension H | Decimal | yes | yes |  |
| `zp_attribute_productdimensionl` | Product Dimension L | Decimal | yes | yes |  |
| `zp_attribute_productdimensions` | Product Dimensions | String |  | yes |  |
| `zp_attribute_productdimensionw` | Product Dimension W | Decimal | yes | yes |  |
| `zp_attribute_productweight` | Product Weight (g) | Decimal | yes | yes |  |
| `zp_attribute_quantityperlayer` | Quantity Per Layer | Integer |  | yes |  |
| `zp_attribute_secondaryport` | Secondary Port | String |  | yes |  |
| `zp_attribute_sellingunit` | Selling Unit | String |  | yes |  |
| `zp_attribute_sellprice` | Sell Price | Decimal |  | yes |  |
| `zp_attribute_shape` | Shape | String | yes | yes |  |
| `zp_attribute_stockdepartment` | Stock Department | String | yes | yes |  |
| `zp_attribute_stockunit` | Stock Unit | String |  | yes |  |
| `zp_attribute_supplierbarcode` | Supplier Barcode | String |  | yes |  |
| `zp_attribute_thickness` | Thickness | String | yes | yes |  |
| `zp_attribute_umvolume` | UM Volume | String | yes | yes |  |
| `zp_attribute_unitspercase` | Units Per Case | Integer |  | yes |  |
| `zp_attribute_unitsperinner` | Units Per Inner | String |  | yes |  |
| `zp_attribute_zeusbarcode` | Zeus Barcode | String | yes | yes |  |
| `zp_attriibute_excludefromntrastate` | Exclude From Intrastat | Boolean | yes | yes |  |
| `zp_averagecost` | Average Cost | Double |  | yes |  |
| `zp_buyer` | Buyer | Lookup |  | yes | → systemuser |
| `zp_canvasapp` | Canvas App | String |  | yes |  |
| `zp_categorymanager` | Category Manager | String |  | yes |  |
| `zp_cautionstatement` | Caution Statement | String |  | yes |  |
| `zp_complywitheudr` | Comply with EUDR | Boolean |  | yes |  |
| `zp_composability` | Composability | String |  | yes |  |
| `zp_currencycode` | Currency Code | Lookup |  | yes | → transactioncurrency |
| `zp_currencycostconversion` | Currency Cost Conversion | Double |  | yes |  |
| `zp_deliveryterms` | Delivery Terms | Picklist |  | yes | 128700000=CFR - Cost and Freight, 128700001=CIF - Cost/Insurance/Freight, 128700002=CIP - Carriage Insurance Paid To, 128700003=CPT - Carriage Paid To, 128700004=EXW - Ex Works, 128700005=FAS - Free alongside Ship, 128700006=FCA - Free Carrier, 128700007=FOB - Free on Board, 128700008=Others |
| `zp_id` | ID | String |  | yes |  |
| `zp_infosheetimagefile` | Info Sheet Image File | String |  | yes |  |
| `zp_infosheetrevno` | Info sheet Rev No | String |  | yes |  |
| `zp_infosheetrevreason` | Info Sheet Rev Reason | String |  | yes |  |
| `zp_invoiceprice` | Invoice price | Decimal |  | yes |  |
| `zp_lastcost` | Last Cost | Double |  | yes |  |
| `zp_lastreviewdate` | Last Review Date | DateTime |  | yes |  |
| `zp_leadperiod` | Lead Period | Integer | yes | yes |  |
| `zp_maximumstock` | Maximum Stock | Double |  | yes |  |
| `zp_minimumstock` | Minimum Stock | Double |  | yes |  |
| `zp_modeoftransport` | (Deprecated)Mode of Transport | Lookup |  | yes | → zp_modeoftransport |
| `zp_modeoftransport_v2` | Mode of Transport | Picklist |  | yes | 128700000=Sea, 128700001=Rail, 128700002=Road, 128700003=Air, 128700004=Post, 128700005=Fixed Transport Install, 128700006=Inland Waterway, 128700007=Own Propulsion, 128700008=Others |
| `zp_name` | Zeus Stock Code | String |  | yes |  |
| `zp_natureoftransaction` | Nature of Transaction | Picklist |  | yes | 128700000=Purchase, 128700001=Return, 128700002=Change Owner no Comp., 128700003=Process/Repair, 128700004=Others |
| `zp_nextreviewdate` | Next Review Date | DateTime |  | yes |  |
| `zp_packaging_primary_dimensions` | Primary Dimensions | String |  | yes |  |
| `zp_packaging_primary_disposal` | Disposal | Virtual |  | yes | 128700000=Recyclable, 128700001=Reusable, 128700002=Compostable |
| `zp_packaging_primary_material` | Primary Material | String |  | yes |  |
| `zp_packaging_primary_materialbreakdown` | Primary Material Breakdown | String |  | yes |  |
| `zp_packaging_primary_packagingunitweight` | Primary Packaging Unit Weight (g) | String |  | yes |  |
| `zp_packaging_primary_virginorrecycled` | Primary Virgin or Recycled | Picklist |  | yes | 911490000=Virgin, 911490001=Recycled |
| `zp_packaging_secondary_dimensions` | Secondary Dimensions | String |  | yes |  |
| `zp_packaging_secondary_disposal` | Disposal | Virtual |  | yes | 128700000=Recyclable, 128700001=Reusable, 128700002=Compostable |
| `zp_packaging_secondary_material` | Secondary Material | String |  | yes |  |
| `zp_packaging_secondary_materialbreakdown` | Secondary Material Breakdown | String |  | yes |  |
| `zp_packaging_secondary_packagingunitweight` | Secondary Packaging Unit Weight (g) | String |  | yes |  |
| `zp_packaging_secondaryvirginorrecycled` | Secondary Virgin or Recycled | Picklist |  | yes | 911490000=Virgin, 911490001=Recycled |
| `zp_packaging_tertiary_dimensions` | Tertiary Dimensions | String |  | yes |  |
| `zp_packaging_tertiary_disposal` | Disposal | Virtual |  | yes | 128700000=Recyclable, 128700001=Reusable, 128700002=Compostable |
| `zp_packaging_tertiary_material` | Tertiary Material | String |  | yes |  |
| `zp_packaging_tertiary_materialbreakdown` | Tertiary Material Breakdown | String |  | yes |  |
| `zp_packaging_tertiary_packagingunitweight` | Tertiary Packaging Unit Weight (g) | String |  | yes |  |
| `zp_packaging_tertiaryvirginorrecycled` | Tertiary Virgin or Recycled | Picklist |  | yes | 911490000=Virgin, 911490001=Recycled |
| `zp_portoforigincity` | Port of Origin | String |  | yes |  |
| `zp_pricepercase` | Price Per Case | Double |  | yes |  |
| `zp_prodid` | (Deprecated)ProdID | String |  | yes |  |
| `zp_prodidv2` | Prod ID | Integer |  | yes |  |
| `zp_productcategory` | Product Category | Lookup |  | yes | → zp_productcategory |
| `zp_productclaims` | Product Claims | String |  | yes |  |
| `zp_productcode` | Product Code | String |  | yes |  |
| `zp_productdescription` | Product Description | Memo | yes | yes |  |
| `zp_productgroup` | Product Group | Lookup |  | yes | → zp_productgroup |
| `zp_productheightdimension` | Unit | Picklist |  | yes | 128700000=m, 128700001=mm, 128700002=cm, 128700003=dm |
| `zp_productid` | Product | Uniqueidentifier | yes |  |  |
| `zp_productinfosheet` | Product Info Sheet | Virtual |  | yes |  |
| `zp_productionprocess` | Production Process | Memo |  | yes |  |
| `zp_productlengthdimension` | Unit | Picklist |  | yes | 128700000=m, 128700001=mm, 128700002=cm, 128700003=dm |
| `zp_productsubgroup` | Product Sub Group | Lookup |  | yes | → zp_productsubgroup |
| `zp_productwidthdimension` | Unit | Picklist |  | yes | 128700000=m, 128700001=mm, 128700002=cm, 128700003=dm |
| `zp_recorderlevel` | Recorder Level | Double |  | yes |  |
| `zp_revisiondate` | Revision Date | DateTime |  | yes |  |
| `zp_salesperson` | Buyer | Lookup | yes | yes | → cr31c_rit_vwportalbuyer |
| `zp_salesrepresentative` | Sales Representative | Lookup |  | yes | → systemuser |
| `zp_sharepointfiles` | Sharepoint Files | String |  | yes |  |
| `zp_sharepointfolder` | SharePoint Folder | String |  | yes |  |
| `zp_specificationsheeturl` | Specification Sheet URL | String |  | yes |  |
| `zp_status` | Status | Picklist | yes | yes | 128700004=Submitted, 128700000=Draft, 128700001=Buyer Reviewing, 128700002=QA Reviewing, 128700003=ERP Upload |
| `zp_stocklongdescription` | Stock Long Description | String | yes | yes |  |
| `zp_stockshortdescription` | Stock Short Description | String | yes | yes |  |
| `zp_supplieraccount` | Supplier Account | Lookup | yes | yes | → account |
| `zp_supplierlocation` | Supplier Location | String |  | yes |  |
| `zp_suppliername` | (Deprecated)Supplier Name | String |  | yes |  |
| `zp_supplierstockcode` | Supplier Stock Code | String | yes | yes |  |
| `zp_vaterate` | (Deprecated)Vate Rate | Double |  | yes |  |
| `zp_web_abys` | (Deprecated) AbyS | Boolean |  | yes |  |
| `zp_web_acceptedinthemixeddryrecyclablerepak` | Accepted In The Mixed Dry Recyclable - REPAK | Boolean |  | yes |  |
| `zp_web_brccertified` | BRC Certified | Boolean |  | yes |  |
| `zp_web_complywitherga` | Comply with ERGA | Boolean |  | yes |  |
| `zp_web_complywitheutr` | Comply with EUTR | Boolean |  | yes |  |
| `zp_web_enviornmentalbreakdown` | Enviornmental Breakdown | Virtual |  | yes | 128700000=Biodegradable, 128700004=Land fill, 128700001=Compostable, 128700005=Recyclable, 128700006=Reusable, 128700007=Others |
| `zp_web_enviornmentalbreakdownothers` | Enviornmental Breakdown others | String |  | yes |  |
| `zp_web_foodallergens` | Food Allergens | Boolean |  | yes |  |
| `zp_web_fscacertified` | FSCA Certified | Boolean |  | yes |  |
| `zp_web_fscmcertified` | FSCM Certified | Boolean |  | yes |  |
| `zp_web_machinewashable` | Machine Washable | Boolean |  | yes |  |
| `zp_web_microovenfriendly` | Microwave/Oven Friendly? | Boolean |  | yes |  |
| `zp_web_pallettype` | Pallet Type | Picklist |  | yes | 128700000=Standard, 128700001=Euro, 128700002=Other, 128700003=Not Applicable |
| `zp_web_productclaims` | (Deprecated) Product Claims i.e. Latex Free? | Boolean |  | yes |  |
| `zp_web_recycled30` | (Deprecated)Recycled30 | Boolean |  | yes |  |
| `zp_web_recycledpercentage` | Recycled Percentage | Decimal |  | yes |  |
| `zp_web_sellingasfsc` | Selling As FSC | Boolean |  | yes |  |
| `zp_web_shelflifemon` | Shelf Life | Decimal |  | yes |  |
| `zp_web_shelflifeunit` | Shelf Life Unit | Picklist |  | yes | 128700000=Days, 128700001=Months, 128700002=Years |
| `zp_web_spacertified` | SPA Certified | Boolean |  | yes |  |
| `zp_web_storagecondition` | Storage Condition | String |  | yes |  |
| `zp_web_technicallyrecycledinireland` | Technically Recyclable in Ireland | Boolean |  | yes |  |
| `zp_web_temperature` | Temperature | String |  | yes |  |
| `zp_web_tricertified` | TRI Certified | Boolean |  | yes |  |
| `zp_web_webcategory` | Web Category | Boolean | yes | yes |  |
| `zp_web_webopenitem` | Web Open Item | Boolean | yes | yes |  |
| `zp_zeusentity` | Zeus Company | Lookup | yes | yes | → rit_entitymaster |
| `zp_zp_attribute_packagingtype_v2` | Packaging Type | Picklist |  | yes | 128700000=CASE, 128700001=Case-Roll, 128700002=EACH, 128700003=INNER, 128700004=KG, 128700005=PALLET, 128700006=PTHOU, 128700007=ROLL, 128700008=OTHERS |

## Zeus Product Country (`cr31c_rit_portalorigincountry`) · custom

| Field | Name | Type | Required | Custom | Choices / points to |
|---|---|---|---|---|---|
| `cr31c_active` | Active | Boolean |  | yes |  |
| `cr31c_code` | Code | String |  | yes |  |
| `cr31c_id` | ID | Integer |  | yes |  |
| `cr31c_name` | Name | String |  | yes |  |
| `cr31c_rit_portalorigincountryid` | rit_PortalOriginCountry | Uniqueidentifier | yes |  |  |
| `cr31c_type` | Type | Integer |  | yes |  |
| `createdby` | Created By | Lookup |  |  | → systemuser |
| `createdon` | Created On | DateTime |  |  |  |
| `createdonbehalfby` | Created By (Delegate) | Lookup |  |  | → systemuser |
| `importsequencenumber` | Import Sequence Number | Integer |  |  |  |
| `modifiedby` | Modified By | Lookup |  |  | → systemuser |
| `modifiedon` | Modified On | DateTime |  |  |  |
| `modifiedonbehalfby` | Modified By (Delegate) | Lookup |  |  | → systemuser |
| `overriddencreatedon` | Record Created On | DateTime |  |  |  |
| `ownerid` | Owner | Owner | yes |  | → owner |
| `owningbusinessunit` | Owning Business Unit | Lookup |  |  | → businessunit |
| `owningteam` | Owning Team | Lookup |  |  | → team |
| `owninguser` | Owning User | Lookup |  |  | → systemuser |
| `statecode` | Status | State | yes |  | 0=Active, 1=Inactive |
| `statuscode` | Status Reason | Status |  |  | 1=Active, 2=Inactive |
| `timezoneruleversionnumber` | Time Zone Rule Version Number | Integer |  |  |  |
| `utcconversiontimezonecode` | UTC Conversion Time Zone Code | Integer |  |  |  |
| `versionnumber` | Version Number | BigInt |  |  |  |

## (Deprecated)rit_PortalPackagingType (`cr31c_rit_portalpackagingtype`) · custom

| Field | Name | Type | Required | Custom | Choices / points to |
|---|---|---|---|---|---|
| `cr31c_active` | Active | Boolean |  | yes |  |
| `cr31c_code` | Code | String |  | yes |  |
| `cr31c_id` | ID | Integer |  | yes |  |
| `cr31c_name` | Name | String |  | yes |  |
| `cr31c_rit_portalpackagingtypeid` | rit_PortalPackagingType | Uniqueidentifier | yes |  |  |
| `cr31c_type` | Type | Integer |  | yes |  |
| `createdby` | Created By | Lookup |  |  | → systemuser |
| `createdon` | Created On | DateTime |  |  |  |
| `createdonbehalfby` | Created By (Delegate) | Lookup |  |  | → systemuser |
| `importsequencenumber` | Import Sequence Number | Integer |  |  |  |
| `modifiedby` | Modified By | Lookup |  |  | → systemuser |
| `modifiedon` | Modified On | DateTime |  |  |  |
| `modifiedonbehalfby` | Modified By (Delegate) | Lookup |  |  | → systemuser |
| `overriddencreatedon` | Record Created On | DateTime |  |  |  |
| `ownerid` | Owner | Owner | yes |  | → owner |
| `owningbusinessunit` | Owning Business Unit | Lookup |  |  | → businessunit |
| `owningteam` | Owning Team | Lookup |  |  | → team |
| `owninguser` | Owning User | Lookup |  |  | → systemuser |
| `statecode` | Status | State | yes |  | 0=Active, 1=Inactive |
| `statuscode` | Status Reason | Status |  |  | 1=Active, 2=Inactive |
| `timezoneruleversionnumber` | Time Zone Rule Version Number | Integer |  |  |  |
| `utcconversiontimezonecode` | UTC Conversion Time Zone Code | Integer |  |  |  |
| `versionnumber` | Version Number | BigInt |  |  |  |

## (Deprecated)Mode of Transport (`zp_modeoftransport`) · custom

| Field | Name | Type | Required | Custom | Choices / points to |
|---|---|---|---|---|---|
| `createdby` | Created By | Lookup |  |  | → systemuser |
| `createdon` | Created On | DateTime |  |  |  |
| `createdonbehalfby` | Created By (Delegate) | Lookup |  |  | → systemuser |
| `importsequencenumber` | Import Sequence Number | Integer |  |  |  |
| `modifiedby` | Modified By | Lookup |  |  | → systemuser |
| `modifiedon` | Modified On | DateTime |  |  |  |
| `modifiedonbehalfby` | Modified By (Delegate) | Lookup |  |  | → systemuser |
| `overriddencreatedon` | Record Created On | DateTime |  |  |  |
| `ownerid` | Owner | Owner | yes |  | → owner |
| `owningbusinessunit` | Owning Business Unit | Lookup |  |  | → businessunit |
| `owningteam` | Owning Team | Lookup |  |  | → team |
| `owninguser` | Owning User | Lookup |  |  | → systemuser |
| `statecode` | Status | State | yes |  | 0=Active, 1=Inactive |
| `statuscode` | Status Reason | Status |  |  | 1=Active, 2=Inactive |
| `timezoneruleversionnumber` | Time Zone Rule Version Number | Integer |  |  |  |
| `utcconversiontimezonecode` | UTC Conversion Time Zone Code | Integer |  |  |  |
| `versionnumber` | Version Number | BigInt |  |  |  |
| `zp_code` | Code | String |  | yes |  |
| `zp_modeoftransportid` | Mode of Transport | Uniqueidentifier | yes |  |  |
| `zp_name` | Name | String | yes | yes |  |

## Product Category (`zp_productcategory`) · custom

| Field | Name | Type | Required | Custom | Choices / points to |
|---|---|---|---|---|---|
| `createdby` | Created By | Lookup |  |  | → systemuser |
| `createdon` | Created On | DateTime |  |  |  |
| `createdonbehalfby` | Created By (Delegate) | Lookup |  |  | → systemuser |
| `importsequencenumber` | Import Sequence Number | Integer |  |  |  |
| `modifiedby` | Modified By | Lookup |  |  | → systemuser |
| `modifiedon` | Modified On | DateTime |  |  |  |
| `modifiedonbehalfby` | Modified By (Delegate) | Lookup |  |  | → systemuser |
| `overriddencreatedon` | Record Created On | DateTime |  |  |  |
| `ownerid` | Owner | Owner | yes |  | → owner |
| `owningbusinessunit` | Owning Business Unit | Lookup |  |  | → businessunit |
| `owningteam` | Owning Team | Lookup |  |  | → team |
| `owninguser` | Owning User | Lookup |  |  | → systemuser |
| `statecode` | Status | State | yes |  | 0=Active, 1=Inactive |
| `statuscode` | Status Reason | Status |  |  | 1=Active, 2=Inactive |
| `timezoneruleversionnumber` | Time Zone Rule Version Number | Integer |  |  |  |
| `utcconversiontimezonecode` | UTC Conversion Time Zone Code | Integer |  |  |  |
| `versionnumber` | Version Number | BigInt |  |  |  |
| `zp_name` | Name | String | yes | yes |  |
| `zp_productcategoryid` | Product Category | Uniqueidentifier | yes |  |  |

## Product Group (`zp_productgroup`) · custom

| Field | Name | Type | Required | Custom | Choices / points to |
|---|---|---|---|---|---|
| `createdby` | Created By | Lookup |  |  | → systemuser |
| `createdon` | Created On | DateTime |  |  |  |
| `createdonbehalfby` | Created By (Delegate) | Lookup |  |  | → systemuser |
| `importsequencenumber` | Import Sequence Number | Integer |  |  |  |
| `modifiedby` | Modified By | Lookup |  |  | → systemuser |
| `modifiedon` | Modified On | DateTime |  |  |  |
| `modifiedonbehalfby` | Modified By (Delegate) | Lookup |  |  | → systemuser |
| `overriddencreatedon` | Record Created On | DateTime |  |  |  |
| `ownerid` | Owner | Owner | yes |  | → owner |
| `owningbusinessunit` | Owning Business Unit | Lookup |  |  | → businessunit |
| `owningteam` | Owning Team | Lookup |  |  | → team |
| `owninguser` | Owning User | Lookup |  |  | → systemuser |
| `statecode` | Status | State | yes |  | 0=Active, 1=Inactive |
| `statuscode` | Status Reason | Status |  |  | 1=Active, 2=Inactive |
| `timezoneruleversionnumber` | Time Zone Rule Version Number | Integer |  |  |  |
| `utcconversiontimezonecode` | UTC Conversion Time Zone Code | Integer |  |  |  |
| `versionnumber` | Version Number | BigInt |  |  |  |
| `zp_name` | Name | String | yes | yes |  |
| `zp_productgroupid` | Product Group | Uniqueidentifier | yes |  |  |

## Product Sub Group (`zp_productsubgroup`) · custom

| Field | Name | Type | Required | Custom | Choices / points to |
|---|---|---|---|---|---|
| `createdby` | Created By | Lookup |  |  | → systemuser |
| `createdon` | Created On | DateTime |  |  |  |
| `createdonbehalfby` | Created By (Delegate) | Lookup |  |  | → systemuser |
| `importsequencenumber` | Import Sequence Number | Integer |  |  |  |
| `modifiedby` | Modified By | Lookup |  |  | → systemuser |
| `modifiedon` | Modified On | DateTime |  |  |  |
| `modifiedonbehalfby` | Modified By (Delegate) | Lookup |  |  | → systemuser |
| `overriddencreatedon` | Record Created On | DateTime |  |  |  |
| `ownerid` | Owner | Owner | yes |  | → owner |
| `owningbusinessunit` | Owning Business Unit | Lookup |  |  | → businessunit |
| `owningteam` | Owning Team | Lookup |  |  | → team |
| `owninguser` | Owning User | Lookup |  |  | → systemuser |
| `statecode` | Status | State | yes |  | 0=Active, 1=Inactive |
| `statuscode` | Status Reason | Status |  |  | 1=Active, 2=Inactive |
| `timezoneruleversionnumber` | Time Zone Rule Version Number | Integer |  |  |  |
| `utcconversiontimezonecode` | UTC Conversion Time Zone Code | Integer |  |  |  |
| `versionnumber` | Version Number | BigInt |  |  |  |
| `zp_name` | Name | String | yes | yes |  |
| `zp_productsubgroupid` | Product Sub Group | Uniqueidentifier | yes |  |  |

## Product Class Group (`rit_productclassgroup`) · custom

| Field | Name | Type | Required | Custom | Choices / points to |
|---|---|---|---|---|---|
| `createdby` | Created By | Lookup |  |  | → systemuser |
| `createdon` | Created On | DateTime |  |  |  |
| `createdonbehalfby` | Created By (Delegate) | Lookup |  |  | → systemuser |
| `importsequencenumber` | Import Sequence Number | Integer |  |  |  |
| `modifiedby` | Modified By | Lookup |  |  | → systemuser |
| `modifiedon` | Modified On | DateTime |  |  |  |
| `modifiedonbehalfby` | Modified By (Delegate) | Lookup |  |  | → systemuser |
| `overriddencreatedon` | Record Created On | DateTime |  |  |  |
| `ownerid` | Owner | Owner | yes |  | → owner |
| `owningbusinessunit` | Owning Business Unit | Lookup |  |  | → businessunit |
| `owningteam` | Owning Team | Lookup |  |  | → team |
| `owninguser` | Owning User | Lookup |  |  | → systemuser |
| `rit_division` | Division | Lookup | yes | yes | → rit_divisionmaster |
| `rit_name` | Name | String | yes | yes |  |
| `rit_productclassgroupid` | Product Class Group | Uniqueidentifier | yes |  |  |
| `statecode` | Status | State | yes |  | 0=Active, 1=Inactive |
| `statuscode` | Status Reason | Status |  |  | 1=Active, 2=Inactive |
| `timezoneruleversionnumber` | Time Zone Rule Version Number | Integer |  |  |  |
| `utcconversiontimezonecode` | UTC Conversion Time Zone Code | Integer |  |  |  |
| `versionnumber` | Version Number | BigInt |  |  |  |

## Division Master (`rit_divisionmaster`) · custom

| Field | Name | Type | Required | Custom | Choices / points to |
|---|---|---|---|---|---|
| `createdby` | Created By | Lookup |  |  | → systemuser |
| `createdon` | Created On | DateTime |  |  |  |
| `createdonbehalfby` | Created By (Delegate) | Lookup |  |  | → systemuser |
| `importsequencenumber` | Import Sequence Number | Integer |  |  |  |
| `modifiedby` | Modified By | Lookup |  |  | → systemuser |
| `modifiedon` | Modified On | DateTime |  |  |  |
| `modifiedonbehalfby` | Modified By (Delegate) | Lookup |  |  | → systemuser |
| `overriddencreatedon` | Record Created On | DateTime |  |  |  |
| `ownerid` | Owner | Owner | yes |  | → owner |
| `owningbusinessunit` | Owning Business Unit | Lookup |  |  | → businessunit |
| `owningteam` | Owning Team | Lookup |  |  | → team |
| `owninguser` | Owning User | Lookup |  |  | → systemuser |
| `rit_divisionmasterid` | Division Master | Uniqueidentifier | yes |  |  |
| `rit_name` | Name | String | yes | yes |  |
| `statecode` | Status | State | yes |  | 0=Active, 1=Inactive |
| `statuscode` | Status Reason | Status |  |  | 1=Active, 2=Inactive |
| `timezoneruleversionnumber` | Time Zone Rule Version Number | Integer |  |  |  |
| `utcconversiontimezonecode` | UTC Conversion Time Zone Code | Integer |  |  |  |
| `versionnumber` | Version Number | BigInt |  |  |  |

## Product Subcategory (`rit_productsubcategory`) · custom

| Field | Name | Type | Required | Custom | Choices / points to |
|---|---|---|---|---|---|
| `createdby` | Created By | Lookup |  |  | → systemuser |
| `createdon` | Created On | DateTime |  |  |  |
| `createdonbehalfby` | Created By (Delegate) | Lookup |  |  | → systemuser |
| `importsequencenumber` | Import Sequence Number | Integer |  |  |  |
| `modifiedby` | Modified By | Lookup |  |  | → systemuser |
| `modifiedon` | Modified On | DateTime |  |  |  |
| `modifiedonbehalfby` | Modified By (Delegate) | Lookup |  |  | → systemuser |
| `overriddencreatedon` | Record Created On | DateTime |  |  |  |
| `ownerid` | Owner | Owner | yes |  | → owner |
| `owningbusinessunit` | Owning Business Unit | Lookup |  |  | → businessunit |
| `owningteam` | Owning Team | Lookup |  |  | → team |
| `owninguser` | Owning User | Lookup |  |  | → systemuser |
| `rit_category` | Category | Lookup | yes | yes | → rit_productcategory |
| `rit_classgroup` | Class Group | Lookup | yes | yes | → rit_productclassgroup |
| `rit_division` | Division | Lookup | yes | yes | → rit_divisionmaster |
| `rit_name` | Name | String | yes | yes |  |
| `rit_productsubcategoryid` | Product Subcategory | Uniqueidentifier | yes |  |  |
| `statecode` | Status | State | yes |  | 0=Active, 1=Inactive |
| `statuscode` | Status Reason | Status |  |  | 1=Active, 2=Inactive |
| `timezoneruleversionnumber` | Time Zone Rule Version Number | Integer |  |  |  |
| `utcconversiontimezonecode` | UTC Conversion Time Zone Code | Integer |  |  |  |
| `versionnumber` | Version Number | BigInt |  |  |  |

## Product Commodity (`cr31c_vwportalcommoditycode`) · custom

| Field | Name | Type | Required | Custom | Choices / points to |
|---|---|---|---|---|---|
| `cr31c_active` | Active | Boolean |  | yes |  |
| `cr31c_code` | Code | String |  | yes |  |
| `cr31c_id` | ID | Integer |  | yes |  |
| `cr31c_lastsynced` | LastSynced | Memo |  | yes |  |
| `cr31c_name` | Name | String |  | yes |  |
| `cr31c_type` | Type | Integer |  | yes |  |
| `cr31c_vwportalcommoditycodeid` | vwPortalCommodityCode | Uniqueidentifier | yes |  |  |
| `createdby` | Created By | Lookup |  |  | → systemuser |
| `createdon` | Created On | DateTime |  |  |  |
| `createdonbehalfby` | Created By (Delegate) | Lookup |  |  | → systemuser |
| `importsequencenumber` | Import Sequence Number | Integer |  |  |  |
| `modifiedby` | Modified By | Lookup |  |  | → systemuser |
| `modifiedon` | Modified On | DateTime |  |  |  |
| `modifiedonbehalfby` | Modified By (Delegate) | Lookup |  |  | → systemuser |
| `overriddencreatedon` | Record Created On | DateTime |  |  |  |
| `ownerid` | Owner | Owner | yes |  | → owner |
| `owningbusinessunit` | Owning Business Unit | Lookup |  |  | → businessunit |
| `owningteam` | Owning Team | Lookup |  |  | → team |
| `owninguser` | Owning User | Lookup |  |  | → systemuser |
| `statecode` | Status | State | yes |  | 0=Active, 1=Inactive |
| `statuscode` | Status Reason | Status |  |  | 1=Active, 2=Inactive |
| `timezoneruleversionnumber` | Time Zone Rule Version Number | Integer |  |  |  |
| `utcconversiontimezonecode` | UTC Conversion Time Zone Code | Integer |  |  |  |
| `versionnumber` | Version Number | BigInt |  |  |  |

## Entity Master (`rit_entitymaster`) · custom

| Field | Name | Type | Required | Custom | Choices / points to |
|---|---|---|---|---|---|
| `cr744_approveremailid` | Approver Email ID | String |  | yes |  |
| `cr744_currencycode` | Currency Code | String |  | yes |  |
| `cr744_reminderemail` | Reminder Email | Boolean |  | yes |  |
| `cr744_saleappcurrency` | Sales App Currency | String |  | yes |  |
| `cr744_showentity` | showEntity | String |  | yes |  |
| `createdby` | Created By | Lookup |  |  | → systemuser |
| `createdon` | Created On | DateTime |  |  |  |
| `createdonbehalfby` | Created By (Delegate) | Lookup |  |  | → systemuser |
| `emailaddress` | Email Address | String |  |  |  |
| `importsequencenumber` | Import Sequence Number | Integer |  |  |  |
| `modifiedby` | Modified By | Lookup |  |  | → systemuser |
| `modifiedon` | Modified On | DateTime |  |  |  |
| `modifiedonbehalfby` | Modified By (Delegate) | Lookup |  |  | → systemuser |
| `organizationid` | Organization Id | Lookup |  |  | → organization |
| `overriddencreatedon` | Record Created On | DateTime |  |  |  |
| `rit_currency` | Base Currency | Lookup | yes | yes | → transactioncurrency |
| `rit_entityid` | Entity ID | String | yes | yes |  |
| `rit_entitymasterid` | Entity Master | Uniqueidentifier | yes |  |  |
| `rit_entityname` | Entity Name | String | yes | yes |  |
| `rit_isactive` | Active | Boolean | yes | yes |  |
| `rit_region` | Region | Picklist | yes | yes | 911490000=Ireland, 911490001=UK, 911490002=Europe, 911490003=RoW |
| `rit_syncstatus` | Sync Status | Picklist |  | yes | 911490000=Submitted, 911490001=Approved, 911490002=Executing, 911490003=Completed, 911490004=Failed |
| `rit_targetcurrency` | Target Currency | Lookup |  | yes | → transactioncurrency |
| `statecode` | Status | State | yes |  | 0=Active, 1=Inactive |
| `statuscode` | Status Reason | Status |  |  | 1=Active, 2=Inactive |
| `timezoneruleversionnumber` | Time Zone Rule Version Number | Integer |  |  |  |
| `utcconversiontimezonecode` | UTC Conversion Time Zone Code | Integer |  |  |  |
| `versionnumber` | Version Number | BigInt |  |  |  |
| `zc_apkernelcode` | AP Kernel Code | String |  | yes |  |
| `zp_financeapprover` | Finance Approver | String |  | yes |  |
| `zp_lead` | Lead | Lookup |  | yes | → lead |

## Product Category (`rit_productcategory`) · custom

| Field | Name | Type | Required | Custom | Choices / points to |
|---|---|---|---|---|---|
| `createdby` | Created By | Lookup |  |  | → systemuser |
| `createdon` | Created On | DateTime |  |  |  |
| `createdonbehalfby` | Created By (Delegate) | Lookup |  |  | → systemuser |
| `importsequencenumber` | Import Sequence Number | Integer |  |  |  |
| `modifiedby` | Modified By | Lookup |  |  | → systemuser |
| `modifiedon` | Modified On | DateTime |  |  |  |
| `modifiedonbehalfby` | Modified By (Delegate) | Lookup |  |  | → systemuser |
| `overriddencreatedon` | Record Created On | DateTime |  |  |  |
| `ownerid` | Owner | Owner | yes |  | → owner |
| `owningbusinessunit` | Owning Business Unit | Lookup |  |  | → businessunit |
| `owningteam` | Owning Team | Lookup |  |  | → team |
| `owninguser` | Owning User | Lookup |  |  | → systemuser |
| `rit_classgroup` | Class Group | Lookup | yes | yes | → rit_productclassgroup |
| `rit_division` | Division | Lookup | yes | yes | → rit_divisionmaster |
| `rit_name` | Name | String | yes | yes |  |
| `rit_productcategoryid` | Product Category | Uniqueidentifier | yes |  |  |
| `statecode` | Status | State | yes |  | 0=Active, 1=Inactive |
| `statuscode` | Status Reason | Status |  |  | 1=Active, 2=Inactive |
| `timezoneruleversionnumber` | Time Zone Rule Version Number | Integer |  |  |  |
| `utcconversiontimezonecode` | UTC Conversion Time Zone Code | Integer |  |  |  |
| `versionnumber` | Version Number | BigInt |  |  |  |

## Product Application (`rit_productapplication`) · custom

| Field | Name | Type | Required | Custom | Choices / points to |
|---|---|---|---|---|---|
| `createdby` | Created By | Lookup |  |  | → systemuser |
| `createdon` | Created On | DateTime |  |  |  |
| `createdonbehalfby` | Created By (Delegate) | Lookup |  |  | → systemuser |
| `importsequencenumber` | Import Sequence Number | Integer |  |  |  |
| `modifiedby` | Modified By | Lookup |  |  | → systemuser |
| `modifiedon` | Modified On | DateTime |  |  |  |
| `modifiedonbehalfby` | Modified By (Delegate) | Lookup |  |  | → systemuser |
| `overriddencreatedon` | Record Created On | DateTime |  |  |  |
| `ownerid` | Owner | Owner | yes |  | → owner |
| `owningbusinessunit` | Owning Business Unit | Lookup |  |  | → businessunit |
| `owningteam` | Owning Team | Lookup |  |  | → team |
| `owninguser` | Owning User | Lookup |  |  | → systemuser |
| `rit_name` | Name | String | yes | yes |  |
| `rit_productapplicationid` | Product Application | Uniqueidentifier | yes |  |  |
| `statecode` | Status | State | yes |  | 0=Active, 1=Inactive |
| `statuscode` | Status Reason | Status |  |  | 1=Active, 2=Inactive |
| `timezoneruleversionnumber` | Time Zone Rule Version Number | Integer |  |  |  |
| `utcconversiontimezonecode` | UTC Conversion Time Zone Code | Integer |  |  |  |
| `versionnumber` | Version Number | BigInt |  |  |  |
| `zc_ncategory` | Category | Lookup | yes | yes | → rit_productcategory |
| `zc_nclassgroup` | Class Group | Lookup | yes | yes | → rit_productclassgroup |
| `zc_ndivision` | Division | Lookup | yes | yes | → rit_divisionmaster |
| `zc_nsubcategory` | Sub-Category  | Lookup | yes | yes | → rit_productsubcategory |

## Product Material Type (`rit_productmaterialtype`) · custom

| Field | Name | Type | Required | Custom | Choices / points to |
|---|---|---|---|---|---|
| `cr744_division` | Division | Lookup | yes | yes | → rit_divisionmaster |
| `createdby` | Created By | Lookup |  |  | → systemuser |
| `createdon` | Created On | DateTime |  |  |  |
| `createdonbehalfby` | Created By (Delegate) | Lookup |  |  | → systemuser |
| `importsequencenumber` | Import Sequence Number | Integer |  |  |  |
| `modifiedby` | Modified By | Lookup |  |  | → systemuser |
| `modifiedon` | Modified On | DateTime |  |  |  |
| `modifiedonbehalfby` | Modified By (Delegate) | Lookup |  |  | → systemuser |
| `overriddencreatedon` | Record Created On | DateTime |  |  |  |
| `ownerid` | Owner | Owner | yes |  | → owner |
| `owningbusinessunit` | Owning Business Unit | Lookup |  |  | → businessunit |
| `owningteam` | Owning Team | Lookup |  |  | → team |
| `owninguser` | Owning User | Lookup |  |  | → systemuser |
| `rit_name` | Name | String | yes | yes |  |
| `rit_productmaterialtypeid` | Product Material Type | Uniqueidentifier | yes |  |  |
| `statecode` | Status | State | yes |  | 0=Active, 1=Inactive |
| `statuscode` | Status Reason | Status |  |  | 1=Active, 2=Inactive |
| `timezoneruleversionnumber` | Time Zone Rule Version Number | Integer |  |  |  |
| `utcconversiontimezonecode` | UTC Conversion Time Zone Code | Integer |  |  |  |
| `versionnumber` | Version Number | BigInt |  |  |  |
| `zc_newcategory` | Category | Lookup | yes | yes | → rit_productcategory |
| `zc_newclassgroup` | Class Group | Lookup | yes | yes | → rit_productclassgroup |
| `zc_newsubcategory` | Sub-Category  | Lookup | yes | yes | → rit_productsubcategory |

## rit_vwPortalBuyer (`cr31c_rit_vwportalbuyer`) · custom

| Field | Name | Type | Required | Custom | Choices / points to |
|---|---|---|---|---|---|
| `cr31c_active` | Active | Boolean |  | yes |  |
| `cr31c_code` | Code | String |  | yes |  |
| `cr31c_id` | ID | Integer |  | yes |  |
| `cr31c_name` | Name | String |  | yes |  |
| `cr31c_rit_vwportalbuyerid` | rit_vwPortalBuyer | Uniqueidentifier | yes |  |  |
| `cr31c_type` | Type | Integer |  | yes |  |
| `cr744_email` | Email | String |  | yes |  |
| `cr744_entity_code` | Entity_Code | Lookup |  | yes | → rit_entitymaster |
| `cr744_global_buyer_code` | Global_Buyer_Code | String |  | yes |  |
| `createdby` | Created By | Lookup |  |  | → systemuser |
| `createdon` | Created On | DateTime |  |  |  |
| `createdonbehalfby` | Created By (Delegate) | Lookup |  |  | → systemuser |
| `emailaddress` | Email Address | String |  |  |  |
| `importsequencenumber` | Import Sequence Number | Integer |  |  |  |
| `modifiedby` | Modified By | Lookup |  |  | → systemuser |
| `modifiedon` | Modified On | DateTime |  |  |  |
| `modifiedonbehalfby` | Modified By (Delegate) | Lookup |  |  | → systemuser |
| `overriddencreatedon` | Record Created On | DateTime |  |  |  |
| `ownerid` | Owner | Owner | yes |  | → owner |
| `owningbusinessunit` | Owning Business Unit | Lookup |  |  | → businessunit |
| `owningteam` | Owning Team | Lookup |  |  | → team |
| `owninguser` | Owning User | Lookup |  |  | → systemuser |
| `statecode` | Status | State | yes |  | 0=Active, 1=Inactive |
| `statuscode` | Status Reason | Status |  |  | 1=Active, 2=Inactive |
| `timezoneruleversionnumber` | Time Zone Rule Version Number | Integer |  |  |  |
| `utcconversiontimezonecode` | UTC Conversion Time Zone Code | Integer |  |  |  |
| `versionnumber` | Version Number | BigInt |  |  |  |

## Product UOM Master (`cr744_productuommaster`) · custom

| Field | Name | Type | Required | Custom | Choices / points to |
|---|---|---|---|---|---|
| `cr744_description` | Description | String |  | yes |  |
| `cr744_name` | Name | String | yes | yes |  |
| `cr744_productuommasterid` | Product UOM Master | Uniqueidentifier | yes |  |  |
| `createdby` | Created By | Lookup |  |  | → systemuser |
| `createdon` | Created On | DateTime |  |  |  |
| `createdonbehalfby` | Created By (Delegate) | Lookup |  |  | → systemuser |
| `emailaddress` | Email Address | String |  |  |  |
| `importsequencenumber` | Import Sequence Number | Integer |  |  |  |
| `modifiedby` | Modified By | Lookup |  |  | → systemuser |
| `modifiedon` | Modified On | DateTime |  |  |  |
| `modifiedonbehalfby` | Modified By (Delegate) | Lookup |  |  | → systemuser |
| `overriddencreatedon` | Record Created On | DateTime |  |  |  |
| `ownerid` | Owner | Owner | yes |  | → owner |
| `owningbusinessunit` | Owning Business Unit | Lookup |  |  | → businessunit |
| `owningteam` | Owning Team | Lookup |  |  | → team |
| `owninguser` | Owning User | Lookup |  |  | → systemuser |
| `statecode` | Status | State | yes |  | 0=Active, 1=Inactive |
| `statuscode` | Status Reason | Status |  |  | 1=Active, 2=Inactive |
| `timezoneruleversionnumber` | Time Zone Rule Version Number | Integer |  |  |  |
| `utcconversiontimezonecode` | UTC Conversion Time Zone Code | Integer |  |  |  |
| `versionnumber` | Version Number | BigInt |  |  |  |

## Zeus Product Material Breakdown (`zp_zeusproductmaterialbreakdown`) · custom

| Field | Name | Type | Required | Custom | Choices / points to |
|---|---|---|---|---|---|
| `createdby` | Created By | Lookup |  |  | → systemuser |
| `createdon` | Created On | DateTime |  |  |  |
| `createdonbehalfby` | Created By (Delegate) | Lookup |  |  | → systemuser |
| `importsequencenumber` | Import Sequence Number | Integer |  |  |  |
| `modifiedby` | Modified By | Lookup |  |  | → systemuser |
| `modifiedon` | Modified On | DateTime |  |  |  |
| `modifiedonbehalfby` | Modified By (Delegate) | Lookup |  |  | → systemuser |
| `overriddencreatedon` | Record Created On | DateTime |  |  |  |
| `ownerid` | Owner | Owner | yes |  | → owner |
| `owningbusinessunit` | Owning Business Unit | Lookup |  |  | → businessunit |
| `owningteam` | Owning Team | Lookup |  |  | → team |
| `owninguser` | Owning User | Lookup |  |  | → systemuser |
| `statecode` | Status | State | yes |  | 0=Active, 1=Inactive |
| `statuscode` | Status Reason | Status |  |  | 1=Active, 2=Inactive |
| `timezoneruleversionnumber` | Time Zone Rule Version Number | Integer |  |  |  |
| `utcconversiontimezonecode` | UTC Conversion Time Zone Code | Integer |  |  |  |
| `versionnumber` | Version Number | BigInt |  |  |  |
| `zp_breakdown` | Break Down % | Decimal |  | yes |  |
| `zp_category` | Category | Lookup |  | yes | → zp_zeusproductmaterialcategory |
| `zp_countryoforigin` | Country of Origin | Lookup |  | yes | → cr31c_rit_portalorigincountry |
| `zp_material` | Material | Lookup |  | yes | → zp_zeusproductmaterial |
| `zp_name` | ID | String |  | yes |  |
| `zp_product` | Product | Lookup |  | yes | → zp_product |
| `zp_virginorrecycled` | Virgin or Recycled | Picklist |  | yes | 128700000=Virgin, 128700001=Recycled |
| `zp_zeusproductmaterialbreakdownid` | Zeus Product Material Breakdown | Uniqueidentifier | yes |  |  |

## Zeus Product Raw Material Breakdown (`zp_zeusproductrawmaterialbreakdown`) · custom

| Field | Name | Type | Required | Custom | Choices / points to |
|---|---|---|---|---|---|
| `createdby` | Created By | Lookup |  |  | → systemuser |
| `createdon` | Created On | DateTime |  |  |  |
| `createdonbehalfby` | Created By (Delegate) | Lookup |  |  | → systemuser |
| `importsequencenumber` | Import Sequence Number | Integer |  |  |  |
| `modifiedby` | Modified By | Lookup |  |  | → systemuser |
| `modifiedon` | Modified On | DateTime |  |  |  |
| `modifiedonbehalfby` | Modified By (Delegate) | Lookup |  |  | → systemuser |
| `overriddencreatedon` | Record Created On | DateTime |  |  |  |
| `ownerid` | Owner | Owner | yes |  | → owner |
| `owningbusinessunit` | Owning Business Unit | Lookup |  |  | → businessunit |
| `owningteam` | Owning Team | Lookup |  |  | → team |
| `owninguser` | Owning User | Lookup |  |  | → systemuser |
| `statecode` | Status | State | yes |  | 0=Active, 1=Inactive |
| `statuscode` | Status Reason | Status |  |  | 1=Active, 2=Inactive |
| `timezoneruleversionnumber` | Time Zone Rule Version Number | Integer |  |  |  |
| `utcconversiontimezonecode` | UTC Conversion Time Zone Code | Integer |  |  |  |
| `versionnumber` | Version Number | BigInt |  |  |  |
| `zp_allocationpercent` | Allocation Percent  | Decimal |  | yes |  |
| `zp_finishedproduct` | Product | Lookup |  | yes | → zp_product |
| `zp_id` | ID | String | yes | yes |  |
| `zp_recipeproduct` | Recipe Product | Lookup |  | yes | → zp_product |
| `zp_zeusproductrawmaterialbreakdownid` | Zeus Product Raw Material Breakdown | Uniqueidentifier | yes |  |  |

## Supplier Stock Registration Process (`zp_supplierstockregistrationprocess`) · custom

| Field | Name | Type | Required | Custom | Choices / points to |
|---|---|---|---|---|---|
| `activestageid` | Active Stage | Lookup |  |  | → processstage |
| `activestagestartedon` | Active Stage Started On | DateTime |  |  |  |
| `bpf_duration` | Duration | Integer |  | yes |  |
| `bpf_name` | Name | String | yes | yes |  |
| `bpf_zp_productid` | Zp_Product | Lookup |  | yes | → zp_product |
| `businessprocessflowinstanceid` | Supplier Stock Registration Process | Uniqueidentifier | yes |  |  |
| `completedon` | Completed On | DateTime |  |  |  |
| `createdby` | Created By | Lookup |  |  | → systemuser |
| `createdon` | Created On | DateTime |  |  |  |
| `createdonbehalfby` | Created By (Delegate) | Lookup |  |  | → systemuser |
| `importsequencenumber` | Import Sequence Number | Integer |  |  |  |
| `modifiedby` | Modified By | Lookup |  |  | → systemuser |
| `modifiedon` | Modified On | DateTime |  |  |  |
| `modifiedonbehalfby` | Modified By (Delegate) | Lookup |  |  | → systemuser |
| `organizationid` | Organization Id | Lookup |  |  | → organization |
| `overriddencreatedon` | Record Created On | DateTime |  |  |  |
| `processid` | Process | Lookup |  |  | → workflow |
| `statecode` | Status | State | yes |  | 0=Active, 1=Inactive |
| `statuscode` | Status Reason | Status |  |  | 1=Active, 2=Finished, 3=Aborted |
| `timezoneruleversionnumber` | Time Zone Rule Version Number | Integer |  |  |  |
| `traversedpath` | Traversed Path | String |  |  |  |
| `utcconversiontimezonecode` | UTC Conversion Time Zone Code | Integer |  |  |  |
| `versionnumber` | Version Number | BigInt |  |  |  |

## Agora PIM (`zc_agorapim`) · custom

| Field | Name | Type | Required | Custom | Choices / points to |
|---|---|---|---|---|---|
| `createdby` | Created By | Lookup |  |  | → systemuser |
| `createdon` | Created On | DateTime |  |  |  |
| `createdonbehalfby` | Created By (Delegate) | Lookup |  |  | → systemuser |
| `importsequencenumber` | Import Sequence Number | Integer |  |  |  |
| `modifiedby` | Modified By | Lookup |  |  | → systemuser |
| `modifiedon` | Modified On | DateTime |  |  |  |
| `modifiedonbehalfby` | Modified By (Delegate) | Lookup |  |  | → systemuser |
| `overriddencreatedon` | Record Created On | DateTime |  |  |  |
| `ownerid` | Owner | Owner | yes |  | → owner |
| `owningbusinessunit` | Owning Business Unit | Lookup |  |  | → businessunit |
| `owningteam` | Owning Team | Lookup |  |  | → team |
| `owninguser` | Owning User | Lookup |  |  | → systemuser |
| `statecode` | Status | State | yes |  | 0=Active, 1=Inactive |
| `statuscode` | Status Reason | Status |  |  | 1=Active, 2=Inactive |
| `timezoneruleversionnumber` | Time Zone Rule Version Number | Integer |  |  |  |
| `utcconversiontimezonecode` | UTC Conversion Time Zone Code | Integer |  |  |  |
| `versionnumber` | Version Number | BigInt |  |  |  |
| `zc_agorapimid` | Agora PIM | Uniqueidentifier | yes |  |  |
| `zc_availableforcustomprint` | Available for Custom print | Boolean |  | yes |  |
| `zc_canonicaloverride` | canonical override | Boolean |  | yes |  |
| `zc_categorypath` | category path | String |  | yes |  |
| `zc_coldfoodliquids` | Cold Food/Liquids | Boolean |  | yes |  |
| `zc_colduse` | Cold Use | Boolean |  | yes |  |
| `zc_customfieldcf_available_categories` | custom field:cf_available_categories | String |  | yes |  |
| `zc_customfieldcf_delivery_options` | custom field:cf_delivery_options | String |  | yes |  |
| `zc_customfieldcf_specification_url` | custom field:cf_specification_url | String |  | yes |  |
| `zc_customisation1extrasconditionsfield` | customisation 1 : extras : conditions : field | String |  | yes |  |
| `zc_customisation1extrasdefault` | customisation 1 : extras : default | String |  | yes |  |
| `zc_customisation1extrasmandatory` | customisation 1 : extras : mandatory | String |  | yes |  |
| `zc_customisation1extrasmax` | customisation 1 : extras : max | String |  | yes |  |
| `zc_customisation1extrasmaxlength` | customisation 1 : extras : max length | String |  | yes |  |
| `zc_customisation1extrasmaxnumberoffiles` | customisation 1 : extras : max number of files | String |  | yes |  |
| `zc_customisation1extrasmin` | customisation 1 : extras : min | String |  | yes |  |
| `zc_customisation1extrasonceperaddtobasket` | customisation 1 : extras : once per add to basket | String |  | yes |  |
| `zc_customisation1extraspattern` | customisation 1 : extras : pattern | String |  | yes |  |
| `zc_customisation1extrasstep` | customisation 1 : extras : step | String |  | yes |  |
| `zc_customisation1extrasvisibility` | customisation 1 : extras : visibility | String |  | yes |  |
| `zc_customisation1label` | customisation 1 : label | String |  | yes |  |
| `zc_customisation1listtype` | customisation 1 : list type | String |  | yes |  |
| `zc_customisation1modifiertype` | customisation 1 : modifier type | String |  | yes |  |
| `zc_customisation1placeholder` | customisation 1 : placeholder | String |  | yes |  |
| `zc_customisation1pricemodifier` | customisation 1 : price modifier | String |  | yes |  |
| `zc_customisation1type` | customisation 1 : type | String |  | yes |  |
| `zc_customisation1value` | customisation 1 : value | String |  | yes |  |
| `zc_customisation1values1name` | customisation 1 : values 1 : name | String |  | yes |  |
| `zc_customisation1values1pricemodifier` | customisation 1 : values 1 : price modifier | String |  | yes |  |
| `zc_customisation1values2name` | customisation 1 : values 2 : name | String |  | yes |  |
| `zc_customisation1values2pricemodifier` | customisation 1 : values 2 : price modifier | String |  | yes |  |
| `zc_customisation1values3name` | customisation 1 : values 3 : name | String |  | yes |  |
| `zc_customisation1values3pricemodifier` | customisation 1 : values 3 : price modifier | String |  | yes |  |
| `zc_defaultvariant` | default variant | String |  | yes |  |
| `zc_freezersafe` | Freezer Safe | Boolean |  | yes |  |
| `zc_hasserialnumber` | has serial number | Boolean |  | yes |  |
| `zc_hideincategories` | hide in categories | Boolean |  | yes |  |
| `zc_holdliquids` | Hold Liquids | Boolean |  | yes |  |
| `zc_hotfoodfriendly` | Hot Food Friendly | Boolean |  | yes |  |
| `zc_image1` | image 1 | String |  | yes |  |
| `zc_image2` | image 2 | String |  | yes |  |
| `zc_image3` | image 3 | String |  | yes |  |
| `zc_image4` | image 4 | String |  | yes |  |
| `zc_image5` | image 5 | String |  | yes |  |
| `zc_image6` | image 6 | String |  | yes |  |
| `zc_limitoneperorder` | limit one per order | Boolean |  | yes |  |
| `zc_metadescription` | meta description | Memo |  | yes |  |
| `zc_metatitle` | meta title | String |  | yes |  |
| `zc_name` | Name | String | yes | yes |  |
| `zc_onsale` | on sale | Boolean |  | yes |  |
| `zc_preorderunavailable` | preorder unavailable | Boolean |  | yes |  |
| `zc_product` | Product | Lookup |  | yes | → product |
| `zc_publishdate` | publish date | DateTime |  | yes |  |
| `zc_saleprice` | sale price | Decimal |  | yes |  |
| `zc_slug` | slug | String |  | yes |  |
| `zc_tabbedcontent1content` | tabbed content 1 : content | String |  | yes |  |
| `zc_tabbedcontent1name` | tabbed content 1 : name | String |  | yes |  |
| `zc_tabbedcontent1type` | tabbed content 1 : type | String |  | yes |  |
| `zc_tabbedcontent2content` | tabbed content 2 : content | String |  | yes |  |
| `zc_tabbedcontent2name` | tabbed content 2 : name | String |  | yes |  |
| `zc_tabbedcontent2type` | tabbed content 2 : type | String |  | yes |  |
| `zc_tabbedcontent3content` | tabbed content 3 : content | String |  | yes |  |
| `zc_tabbedcontent3name` | tabbed content 3 : name | String |  | yes |  |
| `zc_tabbedcontent3type` | tabbed content 3 : type | String |  | yes |  |
| `zc_tabbedcontent4content` | tabbed content 4 : content | String |  | yes |  |
| `zc_tabbedcontent4name` | tabbed content 4 : name | String |  | yes |  |
| `zc_tabbedcontent4type` | tabbed content 4 : type | String |  | yes |  |
| `zc_tabbedcontent5content` | tabbed content 5 : content | String |  | yes |  |
| `zc_tabbedcontent5name` | tabbed content 5 : name | String |  | yes |  |
| `zc_tabbedcontent5type` | tabbed content 5 : type | String |  | yes |  |
| `zc_tag1` | tag 1 | String |  | yes |  |
| `zc_tag2` | tag 2 | String |  | yes |  |
| `zc_tag3` | tag 3 | String |  | yes |  |
| `zc_tag4` | tag 4 | String |  | yes |  |
| `zc_tag5` | tag 5 | String |  | yes |  |
| `zc_tag6` | tag 6 | String |  | yes |  |
| `zc_tag7` | tag 7 | String |  | yes |  |
| `zc_usecanonicalurl` | use canonical url | Boolean |  | yes |  |
| `zc_visible` | visible | Boolean |  | yes |  |
| `zc_zeusproduct` | Zeus Product | Lookup |  | yes | → zp_product |

## Zeus Product Material Category (`zp_zeusproductmaterialcategory`) · custom

| Field | Name | Type | Required | Custom | Choices / points to |
|---|---|---|---|---|---|
| `createdby` | Created By | Lookup |  |  | → systemuser |
| `createdon` | Created On | DateTime |  |  |  |
| `createdonbehalfby` | Created By (Delegate) | Lookup |  |  | → systemuser |
| `importsequencenumber` | Import Sequence Number | Integer |  |  |  |
| `modifiedby` | Modified By | Lookup |  |  | → systemuser |
| `modifiedon` | Modified On | DateTime |  |  |  |
| `modifiedonbehalfby` | Modified By (Delegate) | Lookup |  |  | → systemuser |
| `overriddencreatedon` | Record Created On | DateTime |  |  |  |
| `ownerid` | Owner | Owner | yes |  | → owner |
| `owningbusinessunit` | Owning Business Unit | Lookup |  |  | → businessunit |
| `owningteam` | Owning Team | Lookup |  |  | → team |
| `owninguser` | Owning User | Lookup |  |  | → systemuser |
| `statecode` | Status | State | yes |  | 0=Active, 1=Inactive |
| `statuscode` | Status Reason | Status |  |  | 1=Active, 2=Inactive |
| `timezoneruleversionnumber` | Time Zone Rule Version Number | Integer |  |  |  |
| `utcconversiontimezonecode` | UTC Conversion Time Zone Code | Integer |  |  |  |
| `versionnumber` | Version Number | BigInt |  |  |  |
| `zp_material` | Material | Lookup |  | yes | → zp_zeusproductmaterial |
| `zp_name` | Name | String | yes | yes |  |
| `zp_zeusproductmaterialcategoryid` | Zeus Product Material Category | Uniqueidentifier | yes |  |  |

## Zeus Product Material (`zp_zeusproductmaterial`) · custom

| Field | Name | Type | Required | Custom | Choices / points to |
|---|---|---|---|---|---|
| `createdby` | Created By | Lookup |  |  | → systemuser |
| `createdon` | Created On | DateTime |  |  |  |
| `createdonbehalfby` | Created By (Delegate) | Lookup |  |  | → systemuser |
| `importsequencenumber` | Import Sequence Number | Integer |  |  |  |
| `modifiedby` | Modified By | Lookup |  |  | → systemuser |
| `modifiedon` | Modified On | DateTime |  |  |  |
| `modifiedonbehalfby` | Modified By (Delegate) | Lookup |  |  | → systemuser |
| `overriddencreatedon` | Record Created On | DateTime |  |  |  |
| `ownerid` | Owner | Owner | yes |  | → owner |
| `owningbusinessunit` | Owning Business Unit | Lookup |  |  | → businessunit |
| `owningteam` | Owning Team | Lookup |  |  | → team |
| `owninguser` | Owning User | Lookup |  |  | → systemuser |
| `statecode` | Status | State | yes |  | 0=Active, 1=Inactive |
| `statuscode` | Status Reason | Status |  |  | 1=Active, 2=Inactive |
| `timezoneruleversionnumber` | Time Zone Rule Version Number | Integer |  |  |  |
| `utcconversiontimezonecode` | UTC Conversion Time Zone Code | Integer |  |  |  |
| `versionnumber` | Version Number | BigInt |  |  |  |
| `zp_material` | Material | String | yes | yes |  |
| `zp_subcategory` | Sub Category | String |  | yes |  |
| `zp_zeusproductmaterialid` | Zeus Product Material | Uniqueidentifier | yes |  |  |

## Product (`product`)

| Field | Name | Type | Required | Custom | Choices / points to |
|---|---|---|---|---|---|
| `createdby` | Created By | Lookup |  |  | → systemuser |
| `createdbyexternalparty` | Created By (External Party) | Lookup |  |  | → externalparty |
| `createdon` | Created On | DateTime |  |  |  |
| `createdonbehalfby` | Created By (Delegate) | Lookup |  |  | → systemuser |
| `currentcost` | Current Cost | Money |  |  |  |
| `currentcost_base` | Current Cost (Base) | Money |  |  |  |
| `defaultuomid` | Default Unit | Lookup | yes |  | → uom |
| `defaultuomscheduleid` | Unit Group | Lookup | yes |  | → uomschedule |
| `description` | Description | Memo |  |  |  |
| `dmtimportstate` | Internal Use Only | Integer |  |  |  |
| `entityimageid` |  | Uniqueidentifier |  |  |  |
| `exchangerate` | Exchange Rate | Decimal |  |  |  |
| `hierarchypath` | Hierarchy Path | String |  |  |  |
| `importsequencenumber` | Import Sequence Number | Integer |  |  |  |
| `iskit` | Is Kit | Boolean |  |  |  |
| `isreparented` | Is Reparented | Boolean |  |  |  |
| `isstockitem` | Stock Item | Boolean |  |  |  |
| `modifiedby` | Modified By | Lookup |  |  | → systemuser |
| `modifiedbyexternalparty` | Modified By (External Party) | Lookup |  |  | → externalparty |
| `modifiedon` | Modified On | DateTime |  |  |  |
| `modifiedonbehalfby` | Modified By (Delegate) | Lookup |  |  | → systemuser |
| `msdyn_alsoknownas` | Also Known As | Memo |  | yes |  |
| `msdyn_fieldserviceproducttype` | Field Service Product Type | Picklist |  | yes | 690970000=Inventory, 690970001=Non-Inventory, 690970002=Service |
| `msdyn_gdproptout` | GDPR Optout | Boolean |  | yes |  |
| `msdyn_scopes` | Scopes | String |  | yes |  |
| `name` | Name | String | yes |  |  |
| `organizationid` | Organization | Lookup | yes |  | → organization |
| `overriddencreatedon` | Record Created On | DateTime |  |  |  |
| `parentproductid` | Parent | Lookup |  |  | → product |
| `price` | List Price | Money |  |  |  |
| `price_base` | List Price (Base) | Money |  |  |  |
| `pricelevelid` | Default Price List | Lookup |  |  | → pricelevel |
| `processid` | Process | Uniqueidentifier |  |  |  |
| `productid` | Product | Uniqueidentifier | yes |  |  |
| `productnumber` | Product ID | String | yes |  |  |
| `productstructure` | Product Structure | Picklist | yes |  | 1=Product, 2=Product Family, 3=Product Bundle |
| `producttypecode` | Product Type | Picklist |  |  | 1=Sales Inventory, 2=Miscellaneous Charges, 3=Services, 4=Flat Fees |
| `producturl` | URL | String |  |  |  |
| `quantitydecimal` | Decimals Supported | Integer | yes |  |  |
| `quantityonhand` | Quantity On Hand | Decimal |  |  |  |
| `size` | Size | String |  |  |  |
| `stageid` | (Deprecated) Stage Id | Uniqueidentifier |  |  |  |
| `standardcost` | Standard Cost | Money |  |  |  |
| `standardcost_base` | Standard Cost (Base) | Money |  |  |  |
| `statecode` | Status | State | yes |  | 0=Active, 1=Retired, 2=Draft, 3=Under Revision |
| `statuscode` | Status Reason | Status |  |  | 1=Active, 2=Retired, 0=Draft, 3=Under Revision |
| `stockvolume` | Stock Volume | Decimal |  |  |  |
| `stockweight` | Stock Weight | Decimal |  |  |  |
| `subjectid` | Subject | Lookup |  |  | → subject |
| `suppliername` | Supplier Name | String |  |  |  |
| `timezoneruleversionnumber` | Time Zone Rule Version Number | Integer |  |  |  |
| `transactioncurrencyid` | Currency | Lookup |  |  | → transactioncurrency |
| `traversedpath` | (Deprecated) Traversed Path | String |  |  |  |
| `utcconversiontimezonecode` | UTC Conversion Time Zone Code | Integer |  |  |  |
| `validfromdate` | Valid From | DateTime |  |  |  |
| `validtodate` | Valid To | DateTime |  |  |  |
| `vendorid` | Vendor ID | String |  |  |  |
| `vendorname` | Vendor | String |  |  |  |
| `vendorpartnumber` | Vendor Name | String |  |  |  |
| `versionnumber` | Version Number | BigInt |  |  |  |
